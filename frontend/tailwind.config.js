const c = (n) => `rgb(var(--${n}) / <alpha-value>)`;
const names = ["bg", "panel", "ink", "mute", "line", "accent", "soft", "ok", "warn", "bad", "night", "night2"];
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ...Object.fromEntries(names.map((n) => [n, c(n)])),
        btn: c("btn-bg"),
        btnfg: c("btn-fg"),
      },
      opacity: { 15: "0.15", 85: "0.85" },
      fontFamily: { sans: ['"Segoe UI"', "system-ui", "-apple-system", "sans-serif"] },
    },
  },
  plugins: [],
};
