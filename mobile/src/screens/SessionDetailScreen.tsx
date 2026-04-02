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
import { SessionResponse, SessionsStackParamList } from '../types';

const POLL_INTERVAL_MS = 30_000;

type Props = {
  navigation: NativeStackNavigationProp<SessionsStackParamList, 'SessionDetail'>;
  route: RouteProp<SessionsStackParamList, 'SessionDetail'>;
};

function formatDateTime(ts?: number): string {
  if (!ts) return 'N/A';
  return new Date(ts * 1000).toLocaleString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(start?: number, stop?: number): string {
  if (!start || !stop) return 'N/A';
  const mins = Math.round((stop - start) / 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatTime(ts: number): string {
  return new Date(ts * 1000).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SessionDetailScreen({ route }: Props) {
  const { sessionId } = route.params;
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [polling, setPolling] = useState(false);
  const pollDotAnim = useRef(new Animated.Value(1)).current;
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Pulsing live dot animation
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pollDotAnim, { toValue: 0.2, duration: 700, useNativeDriver: true }),
        Animated.timing(pollDotAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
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

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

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

  const chartData = session.session?.chart_data;
  const sessionData = session.session;

  const actualArr = chartData?.actual_energy_delivered ?? [];
  const predictiveArr = chartData?.predictive_energy_delivered ?? [];
  const timeArr = chartData?.time ?? [];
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
            <Text style={styles.idText}>Session #{String(session._id)}</Text>
          </View>

          {/* Live polling indicator */}
          <View style={styles.liveRow}>
            <Animated.View style={[styles.liveDot, { opacity: pollDotAnim }]} />
            <Text style={styles.liveText}>{polling ? 'Updating…' : 'Live • 30s'}</Text>
          </View>
        </View>

        <Text style={styles.dateText}>{formatDateTime(sessionData?.start_time)}</Text>

        {/* Vehicle + location */}
        {(sessionData?.vehicle_name || session.acs?.parking_space) ? (
          <View style={styles.metaRow}>
            {session.acs?.parking_space ? (
              <MetaChip icon="location" label={String(session.acs.parking_space)} />
            ) : null}
            {sessionData?.vehicle_name && sessionData.vehicle_name !== 'Unknown vehicle' ? (
              <MetaChip icon="car-sport" label={sessionData.vehicle_name} />
            ) : null}
          </View>
        ) : null}

        {/* Stat grid */}
        <View style={styles.statsGrid}>
          <StatCard
            label="Delivered"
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
              color={
                efficiency >= 90
                  ? Colors.accent
                  : efficiency >= 70
                  ? Colors.warning
                  : Colors.error
              }
            />
          )}
          {sessionData?.start_time && sessionData?.stop_time ? (
            <StatCard
              label="Duration"
              value={formatDuration(sessionData.start_time, sessionData.stop_time)}
              icon="time"
              color={Colors.secondary}
            />
          ) : null}
          {sessionData?.kWh_needed ? (
            <StatCard
              label="kWh Needed"
              value={`${sessionData.kWh_needed} kWh`}
              icon="flash"
              color={Colors.warning}
            />
          ) : null}
          {sessionData?.miles_needed ? (
            <StatCard
              label="Miles Needed"
              value={`${sessionData.miles_needed} mi`}
              icon="navigate"
              color={Colors.textSecondary}
            />
          ) : null}
        </View>
      </View>

      {/* Chart section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Energy Delivery Over Time</Text>
        <Text style={styles.sectionSub}>
          Actual vs Predictive (kWh) — {actualArr.length} data points
        </Text>
        <EnergyChart
          actualData={actualArr}
          predictiveData={predictiveArr}
          timeLabels={timeLabels}
        />
      </View>

      {/* Last refreshed */}
      <View style={styles.refreshRow}>
        <Ionicons name="refresh-outline" size={12} color={Colors.textMuted} />
        <Text style={styles.refreshText}>
          Updated: {lastRefreshed.toLocaleTimeString()}
        </Text>
      </View>

      {/* Session metadata */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Session Details</Text>
        <View style={styles.metaGrid}>
          <MetaRow label="Session ID" value={String(session._id)} />
          {sessionData?.cs_id ? <MetaRow label="CS ID" value={sessionData.cs_id} /> : null}
          {sessionData?.start_time ? (
            <MetaRow label="Start" value={formatDateTime(sessionData.start_time)} />
          ) : null}
          {sessionData?.stop_time ? (
            <MetaRow label="Stop" value={formatDateTime(sessionData.stop_time)} />
          ) : null}
          {sessionData?.is_done_charging !== undefined ? (
            <MetaRow
              label="Status"
              value={sessionData.is_done_charging ? 'Completed' : 'In Progress'}
            />
          ) : null}
          {session.acs?.pfid ? (
            <MetaRow label="PFID" value={String(session.acs.pfid)} />
          ) : null}
          {session.acs?.max_amps ? (
            <MetaRow label="Max Amps" value={`${session.acs.max_amps}A`} />
          ) : null}
          {sessionData?.Wh_per_mile ? (
            <MetaRow label="Efficiency" value={`${sessionData.Wh_per_mile} Wh/mi`} />
          ) : null}
        </View>
      </View>
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StatCard({
  label, value, icon, color,
}: {
  label: string; value: string;
  icon: keyof typeof Ionicons.glyphMap; color: string;
}) {
  return (
    <View style={[statStyles.card, { borderLeftColor: color }]}>
      <Ionicons name={icon} size={14} color={color} />
      <Text style={statStyles.value}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

function MetaChip({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  return (
    <View style={chipStyles.chip}>
      <Ionicons name={icon} size={11} color={Colors.textMuted} />
      <Text style={chipStyles.label}>{label}</Text>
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
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  centered: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.bgPrimary, gap: 12, padding: 24,
  },
  loadingText: { color: Colors.textSecondary, fontSize: 14 },
  errorText: { color: Colors.error, fontSize: 15, textAlign: 'center' },
  retryBtn: {
    backgroundColor: Colors.primary, paddingHorizontal: 24,
    paddingVertical: 10, borderRadius: 8,
  },
  retryText: { color: Colors.textInverse, fontWeight: '700' },

  headerCard: {
    backgroundColor: Colors.bgCard, borderRadius: 16,
    borderWidth: 1, borderColor: Colors.border, padding: 16, gap: 10,
  },
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  idBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: Colors.primaryDim, paddingHorizontal: 10,
    paddingVertical: 5, borderRadius: 8,
  },
  idText: { color: Colors.primary, fontWeight: '700', fontSize: 14 },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  liveDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: Colors.accent },
  liveText: { color: Colors.textMuted, fontSize: 11 },
  dateText: { color: Colors.textSecondary, fontSize: 13 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },

  section: {
    backgroundColor: Colors.bgCard, borderRadius: 16,
    borderWidth: 1, borderColor: Colors.border, padding: 16, gap: 8,
  },
  sectionTitle: { color: Colors.textPrimary, fontSize: 16, fontWeight: '700' },
  sectionSub: { color: Colors.textMuted, fontSize: 12, marginBottom: 4 },

  refreshRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'flex-end', gap: 4,
  },
  refreshText: { color: Colors.textMuted, fontSize: 11 },
  metaGrid: { gap: 0 },
});

const statStyles = StyleSheet.create({
  card: {
    flex: 1, minWidth: '45%', backgroundColor: Colors.bgCardElevated,
    borderRadius: 10, borderLeftWidth: 3, padding: 10, gap: 3,
  },
  value: { color: Colors.textPrimary, fontSize: 17, fontWeight: '700' },
  label: { color: Colors.textMuted, fontSize: 11 },
});

const chipStyles = StyleSheet.create({
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.bgCardElevated, paddingHorizontal: 8,
    paddingVertical: 4, borderRadius: 6,
  },
  label: { color: Colors.textMuted, fontSize: 11 },
});

const metaStyles = StyleSheet.create({
  row: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  label: { color: Colors.textMuted, fontSize: 13 },
  value: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600', maxWidth: '60%', textAlign: 'right' },
});
