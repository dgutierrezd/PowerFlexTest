/**
 * API service layer.
 * All network calls go through here so the base URL can be changed in one place.
 */

import axios from 'axios';
import type {
  FilteredSessionsResponse,
  Preferences,
  Session,
  SessionsResponse,
} from '../types';

// Change this to your machine's LAN IP when testing on a physical device.
// e.g. 'http://192.168.1.X:8000'
export const API_BASE_URL = 'http://localhost:8000';

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

/** Fetch all charging sessions. */
export async function getSessions(): Promise<Session[]> {
  const { data } = await client.get<Session[] | SessionsResponse>('/sessions');
  return Array.isArray(data) ? data : (data.sessions ?? []);
}

/** Fetch a single session by id. */
export async function getSession(id: string | number): Promise<Session> {
  const { data } = await client.get<Session>(`/sessions/${id}`);
  return data;
}

/** Filter sessions by actual_energy_delivered threshold. */
export async function filterSessions(
  operator: 'gt' | 'lt',
  value: number,
): Promise<FilteredSessionsResponse> {
  const { data } = await client.get<FilteredSessionsResponse>('/sessions/filter', {
    params: { operator, value },
  });
  return data;
}

// ---------------------------------------------------------------------------
// Preferences
// ---------------------------------------------------------------------------

/** Submit user charging preferences. */
export async function submitPreferences(prefs: Preferences): Promise<unknown> {
  const { data } = await client.post('/preferences', prefs);
  return data;
}
