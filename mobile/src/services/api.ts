/**
 * API service layer.
 *
 * NOTE: The upstream GET /sessions/ only returns a list of integer IDs.
 * To show session data in the list, getSessions() fetches all IDs then
 * concurrently resolves each one via Promise.allSettled.
 */

import axios from 'axios';
import type {
  FilteredSessionsResponse,
  Preferences,
  SessionResponse,
} from '../types';

// Change this to your machine's LAN IP when testing on a physical device.
// e.g. 'http://192.168.1.X:8000'
export const API_BASE_URL = 'http://localhost:8000';

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

/** Fetch all session IDs, then resolve each to a full SessionResponse. */
export async function getSessions(): Promise<SessionResponse[]> {
  const { data: ids } = await client.get<number[]>('/sessions');
  const idList: number[] = Array.isArray(ids) ? ids : [];

  const results = await Promise.allSettled(
    idList.map((id) => client.get<SessionResponse>(`/sessions/${id}`)),
  );

  return results
    .filter(
      (r): r is PromiseFulfilledResult<{ data: SessionResponse }> =>
        r.status === 'fulfilled',
    )
    .map((r) => r.value.data);
}

/** Fetch a single session by id. */
export async function getSession(id: string | number): Promise<SessionResponse> {
  const { data } = await client.get<SessionResponse>(`/sessions/${id}`);
  return data;
}

/** Filter sessions server-side by actual_energy_delivered threshold. */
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
