const c = (n) => `rgb(var(--${n}) / <alpha-value>)`;
const names = [
  "bg",
  "panel",
  "elev",
  "ink",
  "mute",
  "line",
  "accent",
  "accent2",
  "soft",
  "ok",
  "warn",
  "bad",
  "night",
  "night2",
];

export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ...Object.fromEntries(names.map((n) => [n, c(n)])),
        btn: c("btn-bg"),
        btnfg: c("btn-fg"),
      },
      opacity: { 12: "0.12", 15: "0.15", 85: "0.85" },
      fontFamily: {
        sans: ['"Inter"', "system-ui", "-apple-system", "sans-serif"],
        display: ['"Plus Jakarta Sans"', '"Inter"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 32px -12px rgba(0,0,0,0.55)",
        glow: "0 0 0 1px rgba(99,132,255,0.35), 0 10px 30px -8px rgba(79,116,255,0.45)",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        fadeUp: "fadeUp 0.28s cubic-bezier(0.16, 1, 0.3, 1) both",
        shimmer: "shimmer 2s linear infinite",
      },
    },
  },
  plugins: [],
};
