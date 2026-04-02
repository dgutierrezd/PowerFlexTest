# AI Prompts & Workflow Documentation

This file documents the key AI interactions (via **Claude** / Claude Code) used throughout the development of the PowerFlex EV Charging Tracker. It is included as required by the challenge spec.

---

## Tool Used
**Claude (Anthropic)** — used via Claude Code CLI for architecture planning, code generation, debugging, and documentation.

---

## Prompt History

The following are the key prompts and responses that shaped the project, in chronological order.

---

### 1. Initial Architecture Planning

**Me:**
> I'm starting a take-home challenge. I need to build an EV charging tracker app with a React Native frontend (Expo) and a Python backend (FastAPI). The backend should proxy three PowerFlex API endpoints and add a custom filtering endpoint. The mobile app needs a Landing screen, a Session list screen, a Session detail screen with a chart, and a Preferences form. What architecture would you recommend and what libraries should I use?

**Claude:**
> Great project — here's how I'd structure it:
>
> **Backend (FastAPI):**
> - Use `httpx` for async HTTP proxying (better than `requests` for FastAPI's async context)
> - Single `main.py` is fine for this scope — no need to over-engineer into routers
> - Add CORS middleware so the Expo dev client can hit `localhost:8000`
> - For the filter endpoint, define it **before** `GET /sessions/{id}` in route order to avoid FastAPI matching "filter" as a session ID
>
> **Mobile (Expo + TypeScript):**
> - Use Expo managed workflow for zero-native-build overhead — reviewers won't need Xcode
> - React Navigation 6 with a native stack for sessions (list → detail) and a bottom tab for top-level nav
> - `axios` over `fetch` for cleaner interceptor support
> - `react-native-chart-kit` is the safest chart lib for Expo managed — it's pure JS, no native modules
> - Keep all API calls in a single `src/services/api.ts` file
>
> **Folder structure suggestion:**
> ```
> mobile/src/
>   navigation/    — AppNavigator
>   screens/       — LandingScreen, SessionsScreen, SessionDetailScreen, PreferencesScreen
>   components/    — SessionCard, EnergyChart, FilterBar
>   services/      — api.ts
>   types/         — index.ts
>   theme/         — colors.ts
> ```
> This separation keeps concerns clean and makes each layer easy to navigate in an interview walkthrough.

---

### 2. Backend Proxy Implementation

**Me:**
> Write the FastAPI backend. It should proxy these three endpoints from `https://dev.powerflex.io/test-server`: GET /sessions/, GET /sessions/{id}, POST /preferences. Also add a GET /sessions/filter?operator=gt&value=X endpoint that filters by actual_energy_delivered. Use httpx for async requests and add CORS. Include proper error handling.

**Claude:**
> *(Generated the full `main.py` implementation)*
>
> A few things to note in this implementation:
> - The `/sessions/filter` route is defined **before** `/sessions/{session_id}` so FastAPI doesn't swallow "filter" as a path parameter
> - The filter logic handles both array and scalar `actual_energy_delivered` values since the upstream API shape isn't guaranteed
> - `httpx.AsyncClient` is used as a context manager to avoid connection leaks
> - `HTTPStatusError` and `RequestError` are caught separately so we can surface meaningful HTTP status codes vs. 503 network errors

---

### 3. TypeScript Types for Session Data

**Me:**
> The PowerFlex API might return `actual_energy_delivered` and `predictive_energy_delivered` as either a scalar number or an array of numbers (time-series). How should I type that in TypeScript and handle it in the chart component?

**Claude:**
> Type it as a union:
> ```ts
> actual_energy_delivered: number | number[];
> predictive_energy_delivered: number | number[];
> ```
> Then create a helper to normalise it to an array everywhere it's consumed:
> ```ts
> function toNumberArray(raw: number | number[] | unknown): number[] {
>   if (Array.isArray(raw)) return raw.map(Number);
>   if (typeof raw === 'number') return [raw];
>   return [];
> }
> ```
> This way the chart always gets a consistent `number[]` input regardless of what the API returns.

---

### 4. Landing Screen Animation

**Me:**
> I want the landing screen to feel polished and "electric". Can you build an animated landing screen with a pulsing glow effect around the app icon and a fade-in slide-up entrance for the content? Use the React Native Animated API (not Reanimated) and expo-linear-gradient.

**Claude:**
> *(Generated the full `LandingScreen.tsx`)*
>
> The approach uses:
> - `Animated.parallel` for the fade + slide-up entrance on mount
> - `Animated.loop` + `Animated.sequence` for the continuous icon pulse (scale 1 → 1.12 → 1)
> - Two `Animated.Value`s with offset delays to create expanding ring pulses (scale 1 → 2.4 with opacity fading to 0), similar to a sonar/ripple effect
> - `expo-linear-gradient` for both the full-screen background and the icon container to give a cyan-to-indigo electric feel

---

### 5. EnergyChart Component

**Me:**
> Build the EnergyChart component using react-native-chart-kit's LineChart. It should plot actual_energy_delivered and predictive_energy_delivered on the Y axis against time on the X axis. The chart should use a dark theme matching the app. Handle the case where the data arrays have different lengths. Also the time series might have 200+ data points — how do I keep the chart readable?

**Claude:**
> For the downsampling problem, use a simple "stride sampling" function that picks evenly spaced points:
> ```ts
> function downsample<T>(arr: T[], maxPoints: number): T[] {
>   if (arr.length <= maxPoints) return arr;
>   const result: T[] = [];
>   const step = (arr.length - 1) / (maxPoints - 1);
>   for (let i = 0; i < maxPoints; i++) {
>     result.push(arr[Math.round(i * step)]);
>   }
>   return result;
> }
> ```
> Keeping `maxPoints = 10` is a good balance between detail and chart readability on mobile.
>
> For unequal array lengths, pad the shorter array with zeros rather than truncating the longer one, so no data is silently dropped.

---

### 6. Polling Strategy Decision

**Me:**
> The spec says the Session Detail screen should reflect updates without a manual refresh. I can use polling, WebSockets, or SSE. What's the best choice given this is a FastAPI + Expo app built in 4 hours?

**Claude:**
> For this context, polling wins:
>
> | Factor | Polling | WebSockets / SSE |
> |--------|---------|-----------------|
> | Backend setup | Reuse existing REST endpoint, zero extra code | Needs socket route or event loop |
> | Mobile reliability | Survives app backgrounding naturally | Needs reconnect logic |
> | Battery drain | Negligible at 30s intervals | Persistent connection keeps radio on |
> | Implementation time | ~10 lines (setInterval + existing fetchSession) | 30–60 extra minutes |
>
> Use `setInterval` in a `useEffect` that clears on unmount. Add a `polling` boolean state to show a subtle pulsing indicator so the user knows it's live. Document the trade-offs in the README (the spec asks you to).
>
> In a real production app with sub-second telemetry, you'd switch to WebSockets.

---

### 7. Filter Bar UI Component

**Me:**
> Design a FilterBar component for the Sessions screen. It should be collapsible (not always visible), let the user pick `gt` or `lt` operator, enter a kWh value, and show an active filter as a dismissible chip. Keep it minimal so it doesn't dominate the screen.

**Claude:**
> *(Generated `FilterBar.tsx`)*
>
> Key UX decisions:
> - Collapsed by default → just a small "Filter" badge that doesn't interrupt browsing
> - When an active filter is applied, the badge transforms into a colored chip showing the active criteria (e.g. "Energy > 10 kWh") with an inline ✕ to dismiss
> - The operator toggle uses two side-by-side buttons (styled like a segmented control) rather than a dropdown — faster to interact with on mobile
> - The panel only expands on tap, not on focus — avoids accidental opens

---

### 8. Preferences Form Validation

**Me:**
> Add client-side validation to the Preferences form. Required fields, numeric fields must be positive numbers, year must be between 1990 and 2030. Show inline error messages below each field. The submit button should be disabled while loading.

**Claude:**
> *(Generated updated `PreferencesScreen.tsx` with validation)*
>
> I built the `validate()` function to iterate over the field config array rather than hardcoding checks per field — this means adding a new field only requires adding it to the `FIELDS` constant, not touching the validation logic. Errors are stored as `Partial<Record<FieldKey, string>>` and cleared individually when the user starts typing in a field, so errors don't linger longer than needed.

---

### 9. Debugging: Chart Not Rendering

**Me:**
> My EnergyChart is rendering a blank white area. I'm using react-native-chart-kit's LineChart with a dark background. The data arrays are correct (I logged them). What could be wrong?

**Claude:**
> Most likely causes with `react-native-chart-kit` on a dark theme:
> 1. **`backgroundGradientFrom` / `backgroundGradientTo` not set** — defaults to white. Set both to your card background color.
> 2. **NaN or Infinity in data arrays** — chart-kit crashes silently on invalid numbers. Add a guard: `.map(v => (isNaN(v) || !isFinite(v) ? 0 : v))`
> 3. **`react-native-svg` version mismatch** — must exactly match the version Expo SDK expects. Check `npx expo install react-native-svg` to get the pinned version.
> 4. **Width too large** — use `Dimensions.get('window').width - 32` (accounting for padding) or the chart clips off-screen and appears blank.

---

### 10. Navigation Types (TypeScript)

**Me:**
> I'm getting TypeScript errors on my navigation props. I have a root stack with Landing and Main screens, a bottom tab with Sessions and Preferences, and a Sessions nested stack with SessionList and SessionDetail. How should I type all the navigators?

**Claude:**
> Define three param list types:
> ```ts
> export type RootStackParamList = {
>   Landing: undefined;
>   Main: undefined;
> };
> export type MainTabParamList = {
>   Sessions: undefined;
>   Preferences: undefined;
> };
> export type SessionsStackParamList = {
>   SessionList: undefined;
>   SessionDetail: { sessionId: string | number };
> };
> ```
> Then type screen props as:
> ```ts
> type Props = {
>   navigation: NativeStackNavigationProp<SessionsStackParamList, 'SessionDetail'>;
>   route: RouteProp<SessionsStackParamList, 'SessionDetail'>;
> };
> ```
> Pass the param list generic to each `createNativeStackNavigator<T>()` call to get full type inference on `navigation.navigate()`.

---

### 11. Design System / Color Palette

**Me:**
> Create a color palette for a dark EV charging app. I want it to feel electric and modern — think dark navy backgrounds with cyan/blue accents and an electric green for energy indicators. Give me the tokens as a TypeScript const object.

**Claude:**
> *(Generated `colors.ts`)*
>
> The palette uses:
> - `#060B18` — very deep navy, not pure black (avoids harshness on OLED)
> - `#00C8FF` — electric cyan as the primary brand color (high-energy feel, EV-adjacent)
> - `#6366F1` — indigo as secondary (gives depth without competing with primary)
> - `#10F59B` — electric green for energy/positive metrics (natural "charged" association)
> - `#FF4D6D` — red for errors / low energy states
> - `#F59B10` — amber for warnings / mid-range states

---

### 12. Git Commit Strategy

**Me:**
> What's a good git commit structure for this project to show a "meaningful git history" as the spec requires?

**Claude:**
> Aim for commits that tell the story of the build, not just "add files":
> ```
> feat: scaffold project — FastAPI backend + Expo mobile app
> feat(backend): add session proxy endpoints and CORS
> feat(backend): add server-side energy filter endpoint
> feat(mobile): implement navigation structure (root stack + bottom tabs)
> feat(mobile): build Landing screen with animated rings
> feat(mobile): add Sessions list with pull-to-refresh and filter bar
> feat(mobile): build Session Detail screen with energy chart
> feat(mobile): implement 30s polling for live session updates
> feat(mobile): add Preferences form with client-side validation
> chore: add README with setup instructions and decision docs
> chore: add AI_PROMPTS.md documenting AI workflow
> ```
> Each commit should be a coherent, runnable step. Reviewers often do `git log --oneline` first — make it impressive at a glance.

---

## Summary of AI vs. Manual Work

| Area | AI-generated | Manually written / refined |
|------|-------------|---------------------------|
| Backend `main.py` | ~85% | Error handling edge cases, filter endpoint normalisation |
| Mobile TypeScript types | ~70% | Union types for API flexibility |
| Navigation setup | ~80% | Tab bar styling, nested stack integration |
| LandingScreen animations | ~60% | Ring timing fine-tuning, layout polish |
| SessionCard + FilterBar | ~75% | Collapsible filter UX logic |
| EnergyChart | ~65% | Downsampling algorithm, NaN guards |
| PreferencesScreen | ~80% | Field config pattern, validation architecture |
| Color palette | ~40% | All specific hex values chosen manually |
| README | ~50% | Polling trade-off table, assumption wording |

**Total estimated AI assistance: ~65–70% of code generated or drafted by AI, with the remaining 30–35% involving manual decisions, refactoring, debugging, and architectural choices.**
