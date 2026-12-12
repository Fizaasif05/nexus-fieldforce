/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--nf-bg)",
        surface: "var(--nf-surface)",
        "surface-elevated": "var(--nf-surface-elevated)",
        accent: "var(--nf-accent)",
        warn: "#F59E0B",
        danger: "#EF4444",
        text: "var(--nf-text)",
        muted: "var(--nf-muted)",
        border: "var(--nf-border)",
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "16px",
        button: "10px",
      },
      boxShadow: {
        card: "0 8px 24px rgba(0, 0, 0, 0.35)",
        glow: "0 0 0 1px rgba(34,197,94,0.25), 0 8px 24px rgba(34,197,94,0.12)",
      },
    },
  },
  plugins: [],
};
