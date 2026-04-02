"""
PowerFlex EV Charging Tracker - Backend API
FastAPI service that proxies PowerFlex session endpoints and exposes
a custom server-side filtering capability.
"""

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
REQUEST_TIMEOUT = 15.0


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
    Returns all EV charging sessions.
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
        description="Energy threshold in kWh to compare actual_energy_delivered against",
    ),
):
    """
    Custom filtering endpoint — returns sessions where
    `actual_energy_delivered` is greater than (`gt`) or less than (`lt`)
    a user-provided threshold value.

    This filtering is performed server-side after fetching all sessions
    from the upstream PowerFlex API.
    """
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            response = await client.get(f"{POWERFLEX_BASE_URL}/sessions/")
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=exc.response.status_code, detail=str(exc))
    except httpx.RequestError as exc:
        raise HTTPException(status_code=503, detail="Upstream service unavailable.")

    # Normalise: upstream may return a list or {"sessions": [...]}
    session_list = data if isinstance(data, list) else data.get("sessions", [])

    def _get_energy(session: dict) -> float:
        raw = session.get("actual_energy_delivered", 0)
        # The field may be a scalar or the last element of an array
        if isinstance(raw, list):
            return float(raw[-1]) if raw else 0.0
        return float(raw or 0)

    if operator == "gt":
        filtered = [s for s in session_list if _get_energy(s) > value]
    else:
        filtered = [s for s in session_list if _get_energy(s) < value]

    return {
        "sessions": filtered,
        "count": len(filtered),
        "filter": {"operator": operator, "value": value},
    }


@app.get("/sessions/{session_id}", tags=["Sessions"])
async def get_session(session_id: str):
    """
    Proxy: GET https://dev.powerflex.io/test-server/sessions/{id}
    Returns detailed data for a single charging session.
    """
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
            response = await client.get(f"{POWERFLEX_BASE_URL}/sessions/{session_id}")
            response.raise_for_status()
            return response.json()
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
            return response.json()
    except httpx.HTTPStatusError as exc:
        logger.error("Upstream error submitting preferences: %s", exc)
        raise HTTPException(status_code=exc.response.status_code, detail=str(exc))
    except httpx.RequestError as exc:
        logger.error("Network error submitting preferences: %s", exc)
        raise HTTPException(status_code=503, detail="Upstream service unavailable.")
