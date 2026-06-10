/**
 * Kinetic Precision tokens for the driver app — mirrors the web theme
 * (deep navy structure, white cards on slate-50, semantic status colors).
 * See docs/design-system/kinetic-precision.md.
 */
export const colors = {
  navy900: '#131b2e',
  navy800: '#1c2740',
  navy700: '#2a3754',

  bg: '#f8fafc', // slate-50
  card: '#ffffff',
  border: '#e2e8f0', // slate-200
  borderLight: '#f1f5f9', // slate-100

  text: '#0f172a', // slate-900
  textBody: '#334155', // slate-700
  textMuted: '#64748b', // slate-500
  textFaint: '#94a3b8', // slate-400

  emerald: '#059669',
  emeraldBright: '#10b981',
  emeraldTint: '#ecfdf5',
  amber: '#b45309',
  amberBright: '#f59e0b',
  amberTint: '#fffbeb',
  red: '#b91c1c',
  redBright: '#ef4444',
  redTint: '#fef2f2',
  blue: '#1d4ed8',
  blueBright: '#3b82f6',
  blueTint: '#eff6ff',
  slateTint: '#f1f5f9',
} as const;

export const radius = { sm: 4, md: 8, lg: 12, full: 999 } as const;

export const spacing = (n: number) => n * 4;

/** Minimum touch target for driver-glove-friendly controls. */
export const TOUCH_TARGET = 48;

export const shadowCard = {
  shadowColor: '#0f172a',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.08,
  shadowRadius: 3,
  elevation: 2,
} as const;

export const shadowOverlay = {
  shadowColor: '#0f172a',
  shadowOffset: { width: 0, height: 10 },
  shadowOpacity: 0.12,
  shadowRadius: 15,
  elevation: 8,
} as const;
