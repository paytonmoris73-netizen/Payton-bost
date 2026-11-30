/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#0a090d", 1: "#111016", 2: "#17161d", 3: "#201e27" },
        line: "rgba(255,255,255,0.07)",
        luna: { DEFAULT: "rgb(var(--luna) / <alpha-value>)", dark: "rgb(var(--luna-dark) / <alpha-value>)", light: "rgb(var(--luna-light) / <alpha-value>)" },
        lime: { luna: "#9fd3b4" },
        moon: { DEFAULT: "#e6dcc8", dark: "#b9a98a" },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        serif: ["\"Cormorant Garamond\"", "Georgia", "serif"],
      },
      keyframes: {
        pop: { "0%": { transform: "scale(0.9)", opacity: "0" }, "100%": { transform: "scale(1)", opacity: "1" } },
      },
      animation: {
        // Kept for existing markup: now the shared screen entrance (see index.css tokens).
        "fade-up": "screenIn var(--t-screen) var(--ease-out) both",
        pop: "pop var(--t-ui) var(--ease-spring) both",
      },
    },
  },
  plugins: [],
};
