"""
PowerFlex EV Charging Tracker - Backend API
FastAPI service that proxies PowerFlex session endpoints and exposes
a custom server-side filtering capability.

Real API shape (discovered during development):
  GET /sessions/          → list of integer session IDs, e.g. [111, 222, ...]
  GET /sessions/{id}      → full session object with nested session.chart_data
"""

import asyncio
import logging
from typing import Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="PowerFlex EV Charging API",
    description="Backend service for the PowerFlex EV Charging Tracker mobile app.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

POWERFLEX_BASE_URL = "https://dev.powerflex.io/test-server"
REQUEST_TIMEOUT = 20.0


# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class Preferences(BaseModel):
    miles_needed: float
    charge_duration: float
    make: str
    model: str
    year: int
    mileage: float
    battery_size: float

    model_config = {"json_schema_extra": {
        "example": {
            "miles_needed": 12,
            "charge_duration": 12,
            "make": "tesla",
            "model": "s",
            "year": 2020,
            "mileage": 20000,
            "battery_size": 200,
        }
    }}


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

async def _fetch_session(client: httpx.AsyncClient, session_id: int | str) -> dict | None:
    """Fetch a single session; return None on any error."""
    try:
        resp = await client.get(f"{POWERFLEX_BASE_URL}/sessions/{session_id}")
        resp.raise_for_status()
        data = resp.json()
        # Attach the id so callers don't have to infer it
        data["_id"] = session_id
        return data
    except Exception as exc:
        logger.warning("Failed to fetch session %s: %s", session_id, exc)
        return None


def _get_actual_energy(session_obj: dict) -> float:
    """
    Extract the latest actual_energy_delivered value from a session object.
    The field lives at session_obj['session']['chart_data']['actual_energy_delivered']
    and is always a list of numbers.
    """
    raw = (
        session_obj
        .get("session", {})
        .get("chart_data", {})
        .get("actual_energy_delivered", 0)
    )
    if isinstance(raw, list):
        return float(raw[-1]) if raw else 0.0
    return float(raw or 0)


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

@app.get("/health", tags=["Health"])
async def health_check():
    """Simple liveness probe."""
    return {"status": "ok", "service": "powerflex-api"}


# ---------------------------------------------------------------------------
# Sessions
# ---------------------------------------------------------------------------

@app.get("/sessions", tags=["Sessions"])
async def get_sessions():
    """
    Proxy: GET https://dev.powerflex.io/test-server/sessions/
    Returns the raw list of session IDs from the upstream API.
    """
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            response = await client.get(f"{POWERFLEX_BASE_URL}/sessions/")
            response.raise_for_status()
            return response.json()
    except httpx.HTTPStatusError as exc:
        logger.error("Upstream error fetching sessions: %s", exc)
        raise HTTPException(status_code=exc.response.status_code, detail=str(exc))
    except httpx.RequestError as exc:
        logger.error("Network error fetching sessions: %s", exc)
        raise HTTPException(status_code=503, detail="Upstream service unavailable.")


@app.get("/sessions/filter", tags=["Sessions"])
async def filter_sessions(
    operator: Literal["gt", "lt"] = Query(
        ...,
        description="Comparison operator: 'gt' = greater than, 'lt' = less than",
    ),
    value: float = Query(
        ...,
        description=(
            "Energy threshold in kWh. Filters sessions where "
            "actual_energy_delivered (last value in chart_data array) "
            "is greater/less than this value."
        ),
    ),
):
    """
    Custom server-side filtering endpoint.

    1. Fetches all session IDs from the upstream API.
    2. Concurrently fetches full session details for each ID.
    3. Filters by the last value of chart_data.actual_energy_delivered.

    Returns matching session objects with their IDs attached as `_id`.
    """
    # Step 1 — get all IDs
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            ids_resp = await client.get(f"{POWERFLEX_BASE_URL}/sessions/")
            ids_resp.raise_for_status()
            session_ids = ids_resp.json()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=exc.response.status_code, detail=str(exc))
    except httpx.RequestError as exc:
        raise HTTPException(status_code=503, detail="Upstream service unavailable.")

    if not isinstance(session_ids, list):
        session_ids = session_ids.get("sessions", [])

    # Step 2 — fetch all session details concurrently
    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
        fetched = await asyncio.gather(
            *[_fetch_session(client, sid) for sid in session_ids]
        )

    sessions = [s for s in fetched if s is not None]

    # Step 3 — filter
    if operator == "gt":
        filtered = [s for s in sessions if _get_actual_energy(s) > value]
    else:
        filtered = [s for s in sessions if _get_actual_energy(s) < value]

    return {
        "sessions": filtered,
        "count": len(filtered),
        "filter": {"operator": operator, "value": value},
    }


@app.get("/sessions/{session_id}", tags=["Sessions"])
async def get_session(session_id: str):
    """
    Proxy: GET https://dev.powerflex.io/test-server/sessions/{id}
    Returns the full nested session object including chart_data.
    """
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            response = await client.get(f"{POWERFLEX_BASE_URL}/sessions/{session_id}")
            response.raise_for_status()
            data = response.json()
            data["_id"] = session_id
            return data
    except httpx.HTTPStatusError as exc:
        logger.error("Upstream error fetching session %s: %s", session_id, exc)
        raise HTTPException(status_code=exc.response.status_code, detail=str(exc))
    except httpx.RequestError as exc:
        logger.error("Network error fetching session %s: %s", session_id, exc)
        raise HTTPException(status_code=503, detail="Upstream service unavailable.")


# ---------------------------------------------------------------------------
# Preferences
# ---------------------------------------------------------------------------

@app.post("/preferences", tags=["Preferences"])
async def submit_preferences(preferences: Preferences):
    """
    Proxy: POST https://dev.powerflex.io/test-server/preferences
    Submits the user's EV charging preferences.
    """
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            response = await client.post(
                f"{POWERFLEX_BASE_URL}/preferences",
                json=preferences.model_dump(),
            )
            response.raise_for_status()
            # Upstream returns HTTP 200 with an empty body on success
            if not response.text.strip():
                return {"success": True, "message": "Preferences saved."}
            return response.json()
    except httpx.HTTPStatusError as exc:
        logger.error("Upstream error submitting preferences: %s", exc)
        raise HTTPException(status_code=exc.response.status_code, detail=str(exc))
    except httpx.RequestError as exc:
        logger.error("Network error submitting preferences: %s", exc)
        raise HTTPException(status_code=503, detail="Upstream service unavailable.")
