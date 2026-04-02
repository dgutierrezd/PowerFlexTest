import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { Session } from '../types';

interface Props {
  session: Session;
  onPress: () => void;
}

/** Returns a scalar energy value regardless of whether the field is a number or array. */
function resolveEnergy(raw: number | number[] | unknown): number {
  if (typeof raw === 'number') return raw;
  if (Array.isArray(raw) && raw.length > 0) return raw[raw.length - 1] as number;
  return 0;
}

/** Format date string or unix timestamp to readable format */
function formatDate(value?: string | number): string {
  if (!value) return 'N/A';
  const date = typeof value === 'number' ? new Date(value * 1000) : new Date(value);
  if (isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Energy level color: red → yellow → green */
function energyColor(kwh: number): string {
  if (kwh < 5) return Colors.error;
  if (kwh < 15) return Colors.warning;
  return Colors.accent;
}

export default function SessionCard({ session, onPress }: Props) {
  const actual = resolveEnergy(session.actual_energy_delivered);
  const predicted = resolveEnergy(session.predictive_energy_delivered);
  const efficiency = predicted > 0 ? Math.round((actual / predicted) * 100) : null;
  const eColor = energyColor(actual);

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.78}
    >
      {/* Left accent bar */}
      <View style={[styles.accentBar, { backgroundColor: eColor }]} />

      <View style={styles.body}>
        {/* Row 1: ID + date */}
        <View style={styles.row}>
          <View style={styles.idBadge}>
            <Ionicons name="flash" size={11} color={Colors.primary} />
            <Text style={styles.idText}>#{String(session.id)}</Text>
          </View>
          <Text style={styles.date}>{formatDate(session.start_time)}</Text>
        </View>

        {/* Row 2: Energy stats */}
        <View style={styles.statsRow}>
          <EnergyStat label="Delivered" value={actual} color={eColor} />
          <EnergyStat label="Predicted" value={predicted} color={Colors.textSecondary} />
          {efficiency !== null && (
            <EfficiencyStat value={efficiency} />
          )}
        </View>
      </View>

      {/* Arrow */}
      <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} style={styles.arrow} />
    </TouchableOpacity>
  );
}

function EnergyStat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={styles.statBox}>
      <Text style={[styles.statValue, { color }]}>{value.toFixed(1)}</Text>
      <Text style={styles.statUnit}>kWh</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function EfficiencyStat({ value }: { value: number }) {
  const color = value >= 90 ? Colors.accent : value >= 70 ? Colors.warning : Colors.error;
  return (
    <View style={styles.statBox}>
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
  accentBar: {
    width: 4,
    alignSelf: 'stretch',
  },
  body: {
    flex: 1,
    padding: 14,
    gap: 10,
  },
  row: {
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
  idText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  date: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 20,
  },
  statBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
    flexWrap: 'wrap',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  statUnit: {
    fontSize: 10,
    color: Colors.textMuted,
    marginBottom: 1,
  },
  statLabel: {
    position: 'absolute',
    bottom: -14,
    left: 0,
    color: Colors.textMuted,
    fontSize: 10,
  },
  arrow: {
    marginRight: 12,
  },
});
