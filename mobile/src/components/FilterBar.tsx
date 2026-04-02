import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';

interface Props {
  onFilter: (operator: 'gt' | 'lt', value: number) => void;
  onClear: () => void;
  loading: boolean;
  activeFilter: { operator: 'gt' | 'lt'; value: number } | null;
}

export default function FilterBar({ onFilter, onClear, loading, activeFilter }: Props) {
  const [operator, setOperator] = useState<'gt' | 'lt'>('gt');
  const [value, setValue] = useState('');
  const [expanded, setExpanded] = useState(false);

  const handleApply = () => {
    const num = parseFloat(value);
    if (isNaN(num)) return;
    onFilter(operator, num);
    setExpanded(false);
  };

  const handleClear = () => {
    setValue('');
    onClear();
    setExpanded(false);
  };

  return (
    <View style={styles.container}>
      {/* Toggle button */}
      <TouchableOpacity
        style={[styles.toggleBtn, activeFilter && styles.toggleBtnActive]}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.8}
      >
        <Ionicons
          name="filter"
          size={14}
          color={activeFilter ? Colors.textInverse : Colors.primary}
        />
        <Text style={[styles.toggleText, activeFilter && styles.toggleTextActive]}>
          {activeFilter
            ? `Energy ${activeFilter.operator === 'gt' ? '>' : '<'} ${activeFilter.value} kWh`
            : 'Filter'}
        </Text>
        {activeFilter && (
          <TouchableOpacity onPress={handleClear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={14} color={Colors.textInverse} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>

      {/* Expandable panel */}
      {expanded && (
        <View style={styles.panel}>
          <Text style={styles.panelLabel}>actual_energy_delivered</Text>

          {/* Operator toggle */}
          <View style={styles.operatorRow}>
            <OperatorBtn
              label="Greater than"
              symbol=">"
              active={operator === 'gt'}
              onPress={() => setOperator('gt')}
            />
            <OperatorBtn
              label="Less than"
              symbol="<"
              active={operator === 'lt'}
              onPress={() => setOperator('lt')}
            />
          </View>

          {/* Value input */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="e.g. 10"
              placeholderTextColor={Colors.textMuted}
              keyboardType="decimal-pad"
              value={value}
              onChangeText={setValue}
            />
            <Text style={styles.unit}>kWh</Text>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity style={styles.clearBtn} onPress={handleClear}>
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.applyBtn, !value && styles.applyBtnDisabled]}
              onPress={handleApply}
              disabled={!value || loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={Colors.textInverse} />
              ) : (
                <Text style={styles.applyText}>Apply</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

function OperatorBtn({
  label,
  symbol,
  active,
  onPress,
}: {
  label: string;
  symbol: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.opBtn, active && styles.opBtnActive]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={[styles.opSymbol, active && styles.opSymbolActive]}>{symbol}</Text>
      <Text style={[styles.opLabel, active && styles.opLabelActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  toggleBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  toggleText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  toggleTextActive: {
    color: Colors.textInverse,
  },
  panel: {
    marginTop: 8,
    backgroundColor: Colors.bgCard,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 12,
  },
  panelLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  operatorRow: {
    flexDirection: 'row',
    gap: 8,
  },
  opBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bgPrimary,
  },
  opBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryDim,
  },
  opSymbol: {
    color: Colors.textSecondary,
    fontSize: 16,
    fontWeight: '700',
  },
  opSymbolActive: {
    color: Colors.primary,
  },
  opLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  opLabelActive: {
    color: Colors.primary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgInput,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 16,
    paddingVertical: 10,
  },
  unit: {
    color: Colors.textMuted,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  clearBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  clearText: {
    color: Colors.textSecondary,
    fontWeight: '600',
    fontSize: 14,
  },
  applyBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.primary,
  },
  applyBtnDisabled: {
    opacity: 0.4,
  },
  applyText: {
    color: Colors.textInverse,
    fontWeight: '700',
    fontSize: 14,
  },
});
