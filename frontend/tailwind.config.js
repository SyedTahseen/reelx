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
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 32px -12px rgba(0,0,0,0.55)",
        "card-hover": "0 1px 0 0 rgba(255,255,255,0.06) inset, 0 18px 38px -16px rgba(0,0,0,0.75)",
        glow: "0 0 0 1px rgba(59,130,246,0.35), 0 12px 30px -10px rgba(37,99,235,0.45)",
      },
      keyframes: {
        pageEnter: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        revealUp: {
          "0%": { opacity: "0", transform: "translateY(14px) scale(0.985)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        panelSwap: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        modalBackdrop: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        modalEnter: {
          "0%": { opacity: "0", transform: "translateY(10px) scale(0.96)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        toastIn: {
          "0%": { opacity: "0", transform: "translateX(16px) scale(0.97)" },
          "100%": { opacity: "1", transform: "translateX(0) scale(1)" },
        },
        barRise: {
          "0%": { transform: "scaleY(0)", opacity: "0.3" },
          "100%": { transform: "scaleY(1)", opacity: "1" },
        },
        glowBreath: {
          "0%, 100%": { opacity: "0.78", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.03)" },
        },
      },
      animation: {
        pageEnter: "pageEnter 380ms cubic-bezier(0.22, 1, 0.36, 1) both",
        revealUp: "revealUp 440ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both",
        panelSwap: "panelSwap 260ms cubic-bezier(0.22, 1, 0.36, 1) both",
        modalBackdrop: "modalBackdrop 200ms ease-out both",
        modalEnter: "modalEnter 280ms cubic-bezier(0.22, 1, 0.36, 1) both",
        toastIn: "toastIn 320ms cubic-bezier(0.22, 1, 0.36, 1) both",
        barRise: "barRise 560ms cubic-bezier(0.22, 1, 0.36, 1) var(--d, 0ms) both",
        glowBreath: "glowBreath 9s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
