/**
 * Shared TypeScript types for the PowerFlex app.
 *
 * Real API shape (from live PowerFlex test server):
 *   GET /sessions/          → number[]  (list of IDs: [111, 222, ...])
 *   GET /sessions/{id}      → SessionResponse (deeply nested object)
 */

// ---------------------------------------------------------------------------
// API shapes
// ---------------------------------------------------------------------------

export interface ChartData {
  actual_energy_delivered: number[];
  predictive_energy_delivered: number[];
  time: number[];
  actual_amps_now?: number;
  current_index?: number;
}

export interface SessionData {
  chart_data: ChartData;
  /** Unix timestamp seconds */
  start_time: number;
  stop_time?: number;
  cs_id?: string;
  kWh_delivered?: number;
  kWh_needed?: number;
  miles_needed?: number;
  is_done_charging?: boolean;
  vehicle_name?: string;
  Wh_per_mile?: number;
  pricing?: Record<string, unknown>;
}

/** Full session response from GET /sessions/{id} */
export interface SessionResponse {
  /** Injected by our backend proxy so callers always have the ID */
  _id: string | number;
  session: SessionData;
  acc?: Record<string, unknown>;
  acs?: {
    parking_space?: string;
    pfid?: string;
    max_amps?: number;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface FilteredSessionsResponse {
  sessions: SessionResponse[];
  count: number;
  filter: {
    operator: 'gt' | 'lt';
    value: number;
  };
}

export interface Preferences {
  miles_needed: number;
  charge_duration: number;
  make: string;
  model: string;
  year: number;
  mileage: number;
  battery_size: number;
}

// ---------------------------------------------------------------------------
// Navigation types
// ---------------------------------------------------------------------------

export type RootStackParamList = {
  Landing: undefined;
  Main: undefined;
};

export type MainTabParamList = {
  Sessions: undefined;
  Preferences: undefined;
};

export type SessionsStackParamList = {
  SessionList: undefined;
  SessionDetail: { sessionId: string | number };
};
