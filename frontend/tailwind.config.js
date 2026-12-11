const c = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: { extend: {
    colors: Object.fromEntries(["bg","panel","ink","mute","line","accent","soft","ok","warn","bad","night","night2"].map((n) => [n, c(n)])),
      btn: c("btn-bg"), btnfg: c("btn-fg"),
    fontFamily: { sans: ['"Segoe UI"', "system-ui", "-apple-system", "sans-serif"] },
  } },
  plugins: [],
};
