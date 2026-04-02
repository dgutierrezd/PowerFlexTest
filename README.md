# PowerFlex EV Charging Tracker

A fullstack EV charging tracker app built with **React Native (Expo)** and **Python (FastAPI)**.  
Users can view their charging session history, inspect energy delivery charts in real time, and manage their vehicle charging preferences.

---

## Project Structure

```
PowerFlex/
├── backend/          # FastAPI service (Python)
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
└── mobile/           # Expo React Native app (TypeScript)
    ├── App.tsx
    ├── app.json
    ├── package.json
    └── src/
        ├── navigation/
        ├── screens/
        ├── components/
        ├── services/
        ├── theme/
        └── types/
```

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | ≥ 18 |
| Python | ≥ 3.11 |
| Expo CLI | latest (`npm install -g expo-cli`) |
| iOS Simulator | Xcode ≥ 15 (macOS only) |
| Android Emulator | Android Studio |
| Expo Go app | iOS / Android (optional for physical device) |

---

## Backend Setup

```bash
cd backend

# 1. Create and activate a virtual environment
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. (Optional) Copy env file — no secrets required yet
cp .env.example .env

# 4. Start the server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at **http://localhost:8000**.  
Interactive docs: **http://localhost:8000/docs**

### Backend Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Liveness check |
| `GET` | `/sessions` | All charging sessions |
| `GET` | `/sessions/{id}` | Single session detail |
| `GET` | `/sessions/filter?operator=gt&value=10` | Filter by energy threshold |
| `POST` | `/preferences` | Submit charging preferences |

---

## Mobile Setup

```bash
cd mobile

# 1. Install dependencies
npm install

# 2. Start Expo dev server
npx expo start
```

Then press:
- **`i`** to open on iOS Simulator
- **`a`** to open on Android Emulator
- Scan the QR code with **Expo Go** for a physical device

### Running on a physical device

If running on a physical device, update the API base URL in `src/services/api.ts`:

```ts
// Replace with your machine's LAN IP address
export const API_BASE_URL = 'http://192.168.1.X:8000';
```

---

## App Screens

### Landing Screen
The entry point — displays the PowerFlex brand with animated rings and a glowing logo, setting the tone for an electric / tech experience.

### Sessions Screen
Lists all charging sessions fetched from the backend. Features:
- Pull-to-refresh
- Server-side energy filter (`actual_energy_delivered > / < threshold`)
- Efficiency color coding per card (red → yellow → green)

### Session Detail Screen
Displays a line chart comparing `actual_energy_delivered` vs `predictive_energy_delivered` over `time`.  
**Auto-refresh** is implemented via polling (see rationale below).

### Preferences Screen
Form to submit vehicle charging preferences (`miles_needed`, `charge_duration`, `make`, `model`, `year`, `mileage`, `battery_size`). Includes inline validation and success/error feedback.

---

## Auto-Refresh Approach: Polling

**Decision:** The Session Detail screen polls the backend every **30 seconds** using `setInterval`.

**Why polling over WebSockets / SSE?**

| Concern | Polling (chosen) | WebSockets / SSE |
|---------|-----------------|------------------|
| Backend complexity | Minimal — no persistent connections needed | Requires socket server or SSE event loop |
| Correctness | Sufficient for ~30s data cadence of EV sessions | Overkill unless sub-second updates are needed |
| Mobile battery impact | Negligible at 30s interval | Persistent connection keeps radio awake |
| Reliability on mobile | Simple; reconnects automatically | Needs reconnect logic for background/foreground cycles |
| Scope fit | Matches challenge time constraints | Extra implementation cost |

**Trade-offs acknowledged:**
- Polling generates unnecessary requests if data hasn't changed (can be mitigated with ETags or `If-Modified-Since` headers in a production system).
- There is a maximum 30-second staleness window. Acceptable for this use case — EV sessions update on the order of minutes.
- For a production app with real-time telemetry requirements, WebSockets or Server-Sent Events would be the better choice.

A **pulsing live indicator** in the UI communicates to the user that data is being refreshed automatically.

---

## Filtering Capability

The `/sessions/filter` backend endpoint performs server-side filtering of sessions by `actual_energy_delivered`. The filter is surfaced in the Sessions list screen as a collapsible **Filter Bar** that lets the user choose:
- Operator: **greater than** (`gt`) or **less than** (`lt`)
- Threshold value in kWh

An active filter is displayed as a dismissible chip above the session list.

---

## Assumptions & Decisions

1. **Session data shape** — The upstream API may return either a flat JSON array or an object with a `sessions` key. Both are handled in the backend proxy and mobile service layer. Fields like `actual_energy_delivered` may be a scalar or a time-series array; the app normalises both.

2. **Chart time axis** — The `time` field is treated as relative seconds from session start if values are small (<1 billion), or as Unix timestamps otherwise. Labels are formatted accordingly.

3. **No authentication** — The upstream test API is public. No auth layer was added to keep the scope within the 4-hour window.

4. **Expo managed workflow** — Chosen over bare workflow for faster setup and easier reviewer on-boarding (no Xcode build steps required for simulators).

5. **react-native-chart-kit** — Selected over Victory Native for its simpler API and zero-native-code requirement (pure JS, works in Expo managed workflow without extra build steps).

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile framework | React Native via Expo SDK 52 |
| Language | TypeScript (mobile), Python 3.11+ (backend) |
| Backend framework | FastAPI |
| HTTP client (BE) | httpx (async) |
| HTTP client (FE) | axios |
| Navigation | React Navigation 6 (native stack + bottom tabs) |
| Charts | react-native-chart-kit + react-native-svg |
| Animations | React Native Animated API |
| Gradients | expo-linear-gradient |
| Icons | @expo/vector-icons (Ionicons) |

---

## Running Tests

No automated test suite was included given the 4-hour time constraint. Manual QA was performed against the iOS Simulator and the live PowerFlex test API.
