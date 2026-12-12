export const colors = {
  bg: '#0B1220',
  surface: '#0F172A',
  surfaceElevated: '#162033',
  accent: '#22C55E',
  accentSoft: 'rgba(34, 197, 94, 0.15)',
  warn: '#F59E0B',
  danger: '#EF4444',
  text: '#E2E8F0',
  muted: '#94A3B8',
  border: 'rgba(148, 163, 184, 0.18)',
  glass: 'rgba(15, 23, 42, 0.6)',
} as const;

export const radii = {
  card: '16px',
  button: '10px',
  pill: '999px',
} as const;

export const shadows = {
  card: '0 8px 24px rgba(0, 0, 0, 0.35)',
  glowAccent: '0 0 0 1px rgba(34,197,94,0.25), 0 8px 24px rgba(34,197,94,0.12)',
} as const;

export const fonts = {
  heading: '"Plus Jakarta Sans", Inter, system-ui, -apple-system, sans-serif',
  body: 'Inter, system-ui, -apple-system, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
} as const;

export const spacing = {
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  '2xl': '48px',
} as const;

export const motion = {
  durationFast: 150,
  durationBase: 220,
  durationSlow: 360,
  easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
} as const;

export const tokens = { colors, radii, shadows, fonts, spacing, motion } as const;
export type Tokens = typeof tokens;
