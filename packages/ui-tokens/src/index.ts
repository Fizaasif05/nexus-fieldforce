export const colors = {
  bg: '#08090D',
  surface: '#111318',
  card: '#171A21',
  border: '#262A35',
  primary: '#7C5CFF',
  primaryHover: '#8B6FFF',
  accent: '#22D3EE',
  accent2: '#F472B6',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#F43F5E',
  text: '#F1F5F9',
  muted: '#8B93A5',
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
