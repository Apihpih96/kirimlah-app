import type { Config } from "tailwindcss";

/**
 * KirimLah "Pasar Malam" palette
 *  night  – deep night-blue sky over the stalls
 *  teh    – teh-tarik amber (primary action)
 *  chili  – sambal / chili red (brand mark, alerts)
 *  brand  – pandan green (success, "Sampai")
 *  gold   – songket thread gold (ornament)
 *  cream  – kopitiam marble / santan cream (surfaces)
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#ecf8f0",
          100: "#d3efdc",
          200: "#a9dfbb",
          300: "#73c792",
          400: "#3fae6b",
          500: "#1f9455",
          600: "#167a45",
          700: "#126339",
          800: "#0f4f2e",
          900: "#0b3b23",
        },
        night: {
          DEFAULT: "#101a3a",
          50: "#eef1fa",
          100: "#d9dff2",
          300: "#8d9acb",
          500: "#2f3f7a",
          700: "#18234d",
          800: "#121c40",
          900: "#0b1230",
        },
        teh: { 50: "#fff6e8", 100: "#ffe9c7", 200: "#ffd79a", 300: "#fcc06a", 400: "#f5a93f", 500: "#e08d1c", 600: "#b86d0d", 700: "#8a500a" },
        chili: { 50: "#fdecee", 100: "#fbd3d8", 400: "#e8495c", 500: "#d7263d", 600: "#b81a30", 700: "#8f1325" },
        gold: { 100: "#fbf0cf", 300: "#ecc964", 400: "#dfb03a", 500: "#c4951f", 700: "#7d5d0e" },
        // legacy alias so older class names still resolve
        sun: { 100: "#ffe9c7", 400: "#f5a93f", 500: "#e08d1c", 700: "#8a500a" },
        ink: { DEFAULT: "#16182a", soft: "#3a3d55", mute: "#5d6078" },
        cream: { DEFAULT: "#fbf4e6", deep: "#f4e8d0" },
      },
      fontFamily: {
        sans: [
          "var(--font-body)",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Noto Sans",
          "Noto Sans Bengali",
          "sans-serif",
        ],
        display: ["var(--font-display)", "var(--font-body)", "system-ui", "Noto Sans Bengali", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(22,24,42,.05), 0 8px 24px -8px rgba(22,24,42,.12)",
        lift: "0 2px 4px rgba(22,24,42,.06), 0 18px 40px -12px rgba(16,26,58,.35)",
        press: "0 4px 0 0 rgba(0,0,0,.25)",
        glow: "0 0 0 6px rgba(245,169,63,.18)",
      },
      borderRadius: { "4xl": "2rem" },
    },
  },
  plugins: [],
};
export default config;
