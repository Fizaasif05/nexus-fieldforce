/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--nf-bg)',
        surface: 'var(--nf-surface)',
        card: 'var(--nf-card)',
        border: 'var(--nf-border)',
        primary: 'var(--nf-primary)',
        'primary-hover': 'var(--nf-primary-hover)',
        accent: 'var(--nf-accent)',
        accent2: 'var(--nf-accent2)',
        success: 'var(--nf-success)',
        warning: 'var(--nf-warning)',
        danger: 'var(--nf-danger)',
        text: 'var(--nf-text)',
        muted: 'var(--nf-muted)',
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
        button: '10px',
      },
      boxShadow: {
        card: '0 8px 24px rgba(0, 0, 0, 0.35)',
        glowPrimary: '0 0 0 1px rgba(124,92,255,0.25), 0 8px 24px rgba(124,92,255,0.12)',
        glowAccent: '0 0 0 1px rgba(34,211,238,0.25), 0 8px 24px rgba(34,211,238,0.12)',
      },
    },
  },
  plugins: [],
};
