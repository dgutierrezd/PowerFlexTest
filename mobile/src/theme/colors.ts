/**
 * PowerFlex Design System — Color Tokens
 * Dark-first palette inspired by EV charging aesthetics.
 */

export const Colors = {
  // Backgrounds
  bgPrimary: '#060B18',
  bgCard: '#0F1628',
  bgCardElevated: '#161D35',
  bgInput: '#1A2240',

  // Brand
  primary: '#00C8FF',       // electric cyan — main CTA, active states
  primaryDim: '#004D66',    // muted primary for backgrounds
  secondary: '#6366F1',     // indigo — secondary actions
  accent: '#10F59B',        // electric green — energy/positive indicators
  accentDim: '#063D27',

  // Semantic
  success: '#10F59B',
  warning: '#F59B10',
  error: '#FF4D6D',
  info: '#00C8FF',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#94A3B8',
  textMuted: '#4A5568',
  textInverse: '#060B18',

  // Borders & Dividers
  border: '#1E2D4A',
  borderActive: '#00C8FF',

  // Chart colors
  chartActual: '#00C8FF',
  chartPredictive: '#10F59B',
  chartGrid: '#1E2D4A',

  // Gradients (use with LinearGradient)
  gradientStart: '#060B18',
  gradientMid: '#0A1535',
  gradientEnd: '#060B18',
} as const;

export type ColorKey = keyof typeof Colors;
