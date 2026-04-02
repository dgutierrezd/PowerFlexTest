/**
 * Session Detail Screen
 *
 * Auto-refresh strategy: polling every 30 seconds via setInterval.
 * See README for decision rationale and trade-offs.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import EnergyChart from '../components/EnergyChart';
import { getSession } from '../services/api';
import { Colors } from '../theme/colors';
import { Session, SessionsStackParamList } from '../types';

const POLL_INTERVAL_MS = 30_000;

type Props = {
  navigation: NativeStackNavigationProp<SessionsStackParamList, 'SessionDetail'>;
  route: RouteProp<SessionsStackParamList, 'SessionDetail'>;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toNumberArray(raw: number | number[] | unknown): number[] {
  if (Array.isArray(raw)) return (raw as number[]).map(Number);
  if (typeof raw === 'number') return [raw];
  return [];
}

function formatTime(ts: number): string {
  // Handle unix timestamps (seconds) and relative seconds
  if (ts > 1_000_000_000) {
    const d = new Date(ts * 1000);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }
  // Relative seconds → "Xm"
  const min = Math.round(ts / 60);
  return `${min}m`;
}

function formatDateFull(value?: string | number): string {
  if (!value) return 'N/A';
  const d = typeof value === 'number' ? new Date(value * 1000) : new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function SessionDetailScreen({ route, navigation }: Props) {
  const { sessionId } = route.params;
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [polling, setPolling] = useState(false);
  const pollDotAnim = useRef(new Animated.Value(1)).current;
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Pulse animation for the live indicator dot
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pollDotAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
        Animated.timing(pollDotAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const fetchSession = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await getSession(sessionId);
      setSession(data);
      setLastRefreshed(new Date());
    } catch {
      setError('Could not load session data.');
    } finally {
      if (!silent) setLoading(false);
      setPolling(false);
    }
  }, [sessionId]);

  // Initial load
  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  // Polling
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setPolling(true);
      fetchSession(true);
    }, POLL_INTERVAL_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchSession]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading session…</Text>
      </View>
    );
  }

  if (error || !session) {
    return (
      <View style={styles.centered}>
        <Ionicons name="warning-outline" size={40} color={Colors.error} />
        <Text style={styles.errorText}>{error ?? 'Session not found.'}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => fetchSession()}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Build chart data
  const actualArr = toNumberArray(session.actual_energy_delivered);
  const predictiveArr = toNumberArray(session.predictive_energy_delivered);
  const timeArr = toNumberArray(session.time);
  const timeLabels = timeArr.map(formatTime);

  const totalActual = actualArr.length ? actualArr[actualArr.length - 1] : 0;
  const totalPredictive = predictiveArr.length ? predictiveArr[predictiveArr.length - 1] : 0;
  const efficiency =
    totalPredictive > 0 ? Math.round((totalActual / totalPredictive) * 100) : null;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header card */}
      <View style={styles.headerCard}>
        <View style={styles.headerRow}>
          <View style={styles.idBadge}>
            <Ionicons name="flash" size={14} color={Colors.primary} />
            <Text style={styles.idText}>Session #{String(session.id)}</Text>
          </View>

          {/* Live indicator */}
          <View style={styles.liveIndicator}>
            <Animated.View style={[styles.liveDot, { opacity: pollDotAnim }]} />
            <Text style={styles.liveText}>
              {polling ? 'Updating…' : 'Live • 30s poll'}
            </Text>
          </View>
        </View>

        <Text style={styles.dateText}>{formatDateFull(session.start_time)}</Text>

        {/* Stats row */}
        <View style={styles.statsGrid}>
          <StatCard
            label="Actual Delivered"
            value={`${totalActual.toFixed(2)} kWh`}
            icon="battery-charging"
            color={Colors.chartActual}
          />
          <StatCard
            label="Predicted"
            value={`${totalPredictive.toFixed(2)} kWh`}
            icon="analytics"
            color={Colors.chartPredictive}
          />
          {efficiency !== null && (
            <StatCard
              label="Efficiency"
              value={`${efficiency}%`}
              icon="checkmark-circle"
              color={efficiency >= 90 ? Colors.accent : efficiency >= 70 ? Colors.warning : Colors.error}
            />
          )}
          {session.duration !== undefined && (
            <StatCard
              label="Duration"
              value={`${Math.round(Number(session.duration) / 60)} min`}
              icon="time"
              color={Colors.secondary}
            />
          )}
        </View>
      </View>

      {/* Chart section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Energy Over Time</Text>
        <Text style={styles.sectionSubtitle}>
          Actual vs Predictive energy delivery (kWh)
        </Text>
        <View style={styles.chartContainer}>
          <EnergyChart
            actualData={actualArr}
            predictiveData={predictiveArr}
            timeLabels={timeLabels}
          />
        </View>
      </View>

      {/* Last refreshed */}
      <View style={styles.refreshRow}>
        <Ionicons name="refresh" size={12} color={Colors.textMuted} />
        <Text style={styles.refreshText}>
          Last updated: {lastRefreshed.toLocaleTimeString()}
        </Text>
      </View>

      {/* Raw metadata */}
      {session.site_id !== undefined || session.evse_id !== undefined ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Metadata</Text>
          <View style={styles.metaGrid}>
            {session.site_id !== undefined && (
              <MetaRow label="Site ID" value={String(session.site_id)} />
            )}
            {session.evse_id !== undefined && (
              <MetaRow label="EVSE ID" value={String(session.evse_id)} />
            )}
            {session.end_time !== undefined && (
              <MetaRow label="End Time" value={formatDateFull(session.end_time)} />
            )}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}) {
  return (
    <View style={[statStyles.card, { borderLeftColor: color }]}>
      <Ionicons name={icon} size={16} color={color} />
      <Text style={statStyles.value}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={metaStyles.row}>
      <Text style={metaStyles.label}>{label}</Text>
      <Text style={metaStyles.value}>{value}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.bgPrimary },
  content: { padding: 16, paddingBottom: 40, gap: 16 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bgPrimary,
    gap: 12,
    padding: 24,
  },
  loadingText: { color: Colors.textSecondary, fontSize: 14 },
  errorText: { color: Colors.error, fontSize: 15, textAlign: 'center' },
  retryBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: { color: Colors.textInverse, fontWeight: '700' },

  // Header card
  headerCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  idBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primaryDim,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  idText: { color: Colors.primary, fontWeight: '700', fontSize: 14 },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.accent,
  },
  liveText: { color: Colors.textMuted, fontSize: 11 },
  dateText: { color: Colors.textSecondary, fontSize: 13 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },

  // Sections
  section: {
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 6,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  sectionSubtitle: {
    color: Colors.textMuted,
    fontSize: 12,
    marginBottom: 8,
  },
  chartContainer: {
    marginTop: 4,
  },

  refreshRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  refreshText: { color: Colors.textMuted, fontSize: 11 },

  metaGrid: { gap: 8, marginTop: 4 },
});

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: Colors.bgCardElevated,
    borderRadius: 10,
    borderLeftWidth: 3,
    padding: 10,
    gap: 4,
  },
  value: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  label: {
    color: Colors.textMuted,
    fontSize: 11,
  },
});

const metaStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  label: { color: Colors.textMuted, fontSize: 13 },
  value: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600' },
});
