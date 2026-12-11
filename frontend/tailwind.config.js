const c = (n) => `rgb(var(--${n}) / <alpha-value>)`;
const names = [
  "bg",
  "panel",
  "elev",
  "ink",
  "mute",
  "subtle",
  "line",
  "accent",
  "soft",
  "ok",
  "warn",
  "bad",
  "night",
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
        sans: ['"Inter"', "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "sans-serif"],
        display: ['"Inter"', "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      },
      keyframes: {
        pageEnter: {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        modalIn: {
          "0%": { opacity: "0", transform: "scale(0.98)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        toastIn: {
          "0%": { opacity: "0", transform: "translateY(-6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        pageEnter: "pageEnter 180ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
        fadeIn: "fadeIn 150ms ease-out both",
        modalIn: "modalIn 180ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
        toastIn: "toastIn 200ms cubic-bezier(0.2, 0.8, 0.2, 1) both",
      },
    },
  },
  plugins: [],
};
