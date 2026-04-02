/**
 * Shared TypeScript types for the PowerFlex app.
 */

// ---------------------------------------------------------------------------
// API shapes (upstream PowerFlex API)
// ---------------------------------------------------------------------------

export interface Session {
  id: string | number;
  /** May be a scalar (total) or array (time-series) */
  actual_energy_delivered: number | number[];
  /** May be a scalar (total) or array (time-series) */
  predictive_energy_delivered: number | number[];
  /** Time axis — unix timestamps or relative seconds */
  time: number[];
  start_time?: string;
  end_time?: string;
  duration?: number;
  site_id?: string | number;
  evse_id?: string | number;
  [key: string]: unknown;
}

export interface SessionsResponse {
  sessions?: Session[];
  [key: string]: unknown;
}

export interface FilteredSessionsResponse {
  sessions: Session[];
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
