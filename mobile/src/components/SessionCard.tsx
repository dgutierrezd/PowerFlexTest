import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { SessionResponse } from '../types';

interface Props {
  session: SessionResponse;
  onPress: () => void;
}

/** Format a unix timestamp (seconds) to a readable string */
function formatDate(ts?: number): string {
  if (!ts) return 'N/A';
  return new Date(ts * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Energy accent color: low → red, mid → amber, high → green */
function energyColor(kwh: number): string {
  if (kwh < 10) return Colors.error;
  if (kwh < 20) return Colors.warning;
  return Colors.accent;
}

export default function SessionCard({ session, onPress }: Props) {
  const chartData = session.session?.chart_data;
  const sessionData = session.session;

  const actual = chartData?.actual_energy_delivered ?? [];
  const predictive = chartData?.predictive_energy_delivered ?? [];

  // Use last value in series as the "total delivered so far"
  const actualTotal = actual.length > 0 ? actual[actual.length - 1] : 0;
  const predictiveTotal = predictive.length > 0 ? predictive[predictive.length - 1] : 0;

  const efficiency =
    predictiveTotal > 0 ? Math.round((actualTotal / predictiveTotal) * 100) : null;

  const eColor = energyColor(actualTotal);
  const parkingSpace = session.acs?.parking_space as string | undefined;
  const vehicleName = sessionData?.vehicle_name;
  const isDone = sessionData?.is_done_charging;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.78}>
      {/* Left accent bar */}
      <View style={[styles.accentBar, { backgroundColor: eColor }]} />

      <View style={styles.body}>
        {/* Row 1: ID badge + status + date */}
        <View style={styles.topRow}>
          <View style={styles.idBadge}>
            <Ionicons name="flash" size={11} color={Colors.primary} />
            <Text style={styles.idText}>#{String(session._id)}</Text>
          </View>

          <View style={styles.statusRow}>
            {isDone !== undefined && (
              <View style={[styles.statusDot, { backgroundColor: isDone ? Colors.accent : Colors.warning }]} />
            )}
            <Text style={styles.dateText}>
              {formatDate(sessionData?.start_time)}
            </Text>
          </View>
        </View>

        {/* Row 2: location / vehicle */}
        {(parkingSpace || vehicleName) ? (
          <View style={styles.metaRow}>
            {parkingSpace ? (
              <View style={styles.metaChip}>
                <Ionicons name="location" size={10} color={Colors.textMuted} />
                <Text style={styles.metaText}>{parkingSpace}</Text>
              </View>
            ) : null}
            {vehicleName && vehicleName !== 'Unknown vehicle' ? (
              <View style={styles.metaChip}>
                <Ionicons name="car-sport" size={10} color={Colors.textMuted} />
                <Text style={styles.metaText}>{vehicleName}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Row 3: Energy stats */}
        <View style={styles.statsRow}>
          <EnergyStat label="Delivered" value={actualTotal} color={eColor} />
          <EnergyStat label="Predicted" value={predictiveTotal} color={Colors.chartPredictive} />
          {efficiency !== null && <EfficiencyStat value={efficiency} />}
          {sessionData?.kWh_needed ? (
            <EnergyStat label="Needed" value={sessionData.kWh_needed} color={Colors.textMuted} />
          ) : null}
        </View>
      </View>

      <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} style={styles.arrow} />
    </TouchableOpacity>
  );
}

function EnergyStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value.toFixed(1)}</Text>
      <Text style={styles.statUnit}>kWh</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function EfficiencyStat({ value }: { value: number }) {
  const color =
    value >= 90 ? Colors.accent : value >= 70 ? Colors.warning : Colors.error;
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}%</Text>
      <Text style={styles.statLabel}>Efficiency</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: 14,
    marginHorizontal: 16,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  accentBar: { width: 4, alignSelf: 'stretch' },
  body: { flex: 1, padding: 14, gap: 8 },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  idBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryDim,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  idText: { color: Colors.primary, fontSize: 12, fontWeight: '700' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  dateText: { color: Colors.textMuted, fontSize: 11 },

  metaRow: { flexDirection: 'row', gap: 8 },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.bgCardElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  metaText: { color: Colors.textMuted, fontSize: 10 },

  statsRow: { flexDirection: 'row', gap: 18, flexWrap: 'wrap' },
  stat: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  statValue: { fontSize: 15, fontWeight: '700' },
  statUnit: { fontSize: 10, color: Colors.textMuted },
  statLabel: { display: 'none' }, // shown in detail screen; hidden here for density

  arrow: { marginRight: 12 },
});
