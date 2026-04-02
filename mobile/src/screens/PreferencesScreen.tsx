import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { submitPreferences } from '../services/api';
import { Colors } from '../theme/colors';
import { Preferences } from '../types';

type FieldKey = keyof Preferences;

interface FieldConfig {
  key: FieldKey;
  label: string;
  placeholder: string;
  keyboardType: 'default' | 'numeric' | 'decimal-pad';
  unit?: string;
  hint?: string;
}

const FIELDS: FieldConfig[] = [
  {
    key: 'miles_needed',
    label: 'Miles Needed',
    placeholder: '0',
    keyboardType: 'decimal-pad',
    unit: 'mi',
    hint: 'How many miles do you need to drive?',
  },
  {
    key: 'charge_duration',
    label: 'Charge Duration',
    placeholder: '0',
    keyboardType: 'decimal-pad',
    unit: 'hrs',
    hint: 'How long can you charge?',
  },
  {
    key: 'make',
    label: 'Vehicle Make',
    placeholder: 'e.g. Tesla',
    keyboardType: 'default',
  },
  {
    key: 'model',
    label: 'Vehicle Model',
    placeholder: 'e.g. Model S',
    keyboardType: 'default',
  },
  {
    key: 'year',
    label: 'Vehicle Year',
    placeholder: 'e.g. 2022',
    keyboardType: 'numeric',
  },
  {
    key: 'mileage',
    label: 'Current Mileage',
    placeholder: '0',
    keyboardType: 'decimal-pad',
    unit: 'mi',
  },
  {
    key: 'battery_size',
    label: 'Battery Size',
    placeholder: '0',
    keyboardType: 'decimal-pad',
    unit: 'kWh',
    hint: 'Total usable battery capacity',
  },
];

const INITIAL_FORM: Record<FieldKey, string> = {
  miles_needed: '',
  charge_duration: '',
  make: '',
  model: '',
  year: '',
  mileage: '',
  battery_size: '',
};

export default function PreferencesScreen() {
  const [form, setForm] = useState<Record<FieldKey, string>>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const updateField = (key: FieldKey, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    // Clear error on change
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<FieldKey, string>> = {};

    FIELDS.forEach(({ key, label, keyboardType }) => {
      const val = form[key].trim();
      if (!val) {
        newErrors[key] = `${label} is required`;
        return;
      }
      if (keyboardType !== 'default') {
        const num = parseFloat(val);
        if (isNaN(num) || num < 0) {
          newErrors[key] = `${label} must be a valid positive number`;
        }
        if (key === 'year') {
          const yr = parseInt(val, 10);
          if (yr < 1990 || yr > 2030) {
            newErrors[key] = 'Year must be between 1990 and 2030';
          }
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    setSuccess(false);

    const payload: Preferences = {
      miles_needed: parseFloat(form.miles_needed),
      charge_duration: parseFloat(form.charge_duration),
      make: form.make.trim().toLowerCase(),
      model: form.model.trim().toLowerCase(),
      year: parseInt(form.year, 10),
      mileage: parseFloat(form.mileage),
      battery_size: parseFloat(form.battery_size),
    };

    try {
      await submitPreferences(payload);
      setSuccess(true);
      setForm(INITIAL_FORM);
      setErrors({});
    } catch (e: any) {
      const msg =
        e?.response?.data?.detail ?? e?.message ?? 'Failed to submit preferences.';
      Alert.alert('Submission Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    setSuccess(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={88}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Description */}
        <View style={styles.descCard}>
          <Ionicons name="car-sport" size={20} color={Colors.primary} />
          <Text style={styles.descText}>
            Set your vehicle details and charging needs so PowerFlex can
            optimise your session scheduling.
          </Text>
        </View>

        {/* Success banner */}
        {success && (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={20} color={Colors.accent} />
            <Text style={styles.successText}>
              Preferences saved successfully!
            </Text>
          </View>
        )}

        {/* Form fields */}
        <View style={styles.form}>
          {FIELDS.map((field) => (
            <FormField
              key={field.key}
              config={field}
              value={form[field.key]}
              error={errors[field.key]}
              onChange={(v) => updateField(field.key, v)}
            />
          ))}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
            <Ionicons name="refresh" size={16} color={Colors.textSecondary} />
            <Text style={styles.resetText}>Reset</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.submitBtnWrapper}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.submitBtn}
            >
              {loading ? (
                <ActivityIndicator size="small" color={Colors.textPrimary} />
              ) : (
                <>
                  <Ionicons name="checkmark" size={18} color={Colors.textPrimary} />
                  <Text style={styles.submitText}>Save Preferences</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---------------------------------------------------------------------------
// FormField sub-component
// ---------------------------------------------------------------------------

function FormField({
  config,
  value,
  error,
  onChange,
}: {
  config: FieldConfig;
  value: string;
  error?: string;
  onChange: (v: string) => void;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={fieldStyles.wrapper}>
      <Text style={fieldStyles.label}>{config.label}</Text>
      {config.hint && <Text style={fieldStyles.hint}>{config.hint}</Text>}
      <View
        style={[
          fieldStyles.inputRow,
          focused && fieldStyles.inputRowFocused,
          !!error && fieldStyles.inputRowError,
        ]}
      >
        <TextInput
          style={fieldStyles.input}
          placeholder={config.placeholder}
          placeholderTextColor={Colors.textMuted}
          keyboardType={config.keyboardType}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCorrect={false}
          autoCapitalize={config.keyboardType === 'default' ? 'words' : 'none'}
        />
        {config.unit && (
          <Text style={fieldStyles.unit}>{config.unit}</Text>
        )}
      </View>
      {error && (
        <View style={fieldStyles.errorRow}>
          <Ionicons name="alert-circle" size={12} color={Colors.error} />
          <Text style={fieldStyles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.bgPrimary },
  scroll: { flex: 1 },
  content: { padding: 16, paddingBottom: 48, gap: 16 },

  descCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: Colors.primaryDim,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
    padding: 12,
  },
  descText: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },

  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.accentDim,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.accent,
    padding: 12,
  },
  successText: {
    color: Colors.accent,
    fontWeight: '600',
    fontSize: 14,
  },

  form: { gap: 16 },

  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  resetText: { color: Colors.textSecondary, fontWeight: '600' },
  submitBtnWrapper: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  submitText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 15,
  },
});

const fieldStyles = StyleSheet.create({
  wrapper: { gap: 4 },
  label: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  hint: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgInput,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
  },
  inputRowFocused: {
    borderColor: Colors.primary,
  },
  inputRowError: {
    borderColor: Colors.error,
  },
  input: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 16,
    paddingVertical: 12,
  },
  unit: {
    color: Colors.textMuted,
    fontSize: 13,
    marginLeft: 4,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  errorText: {
    color: Colors.error,
    fontSize: 11,
  },
});
