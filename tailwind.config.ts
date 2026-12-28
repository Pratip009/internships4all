import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#0B1220", soft: "#2B3A5E", muted: "#4A5470" },
        paper: { DEFAULT: "#F5F6FA", raised: "#FFFFFF", sunk: "#ECEEF4" },
        line: "#DCE0EA",
        // Brand orange. Kept under its old name so existing classes keep working.
        marigold: { DEFAULT: "#FF5C39", soft: "#FFE7E0", deep: "#C23A1B" },
        moss: { DEFAULT: "#17734A", soft: "#DDF2E7" },
        rose: { DEFAULT: "#C8384F", soft: "#FADDE2" },
        sky: { DEFAULT: "#1A47E5", soft: "#EEF2FF", deep: "#1236B8" },
      },
      fontFamily: {
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: { field: "10px", panel: "18px" },
      boxShadow: {
        lift: "0 1px 0 rgba(22,33,62,0.04), 0 8px 24px -12px rgba(22,33,62,0.18)",
      },
      keyframes: {
        travel: { "0%": { left: "0%" }, "100%": { left: "var(--travel-to)" } },
        pop: { "0%": { transform: "scale(.6)", opacity: "0" }, "100%": { transform: "scale(1)", opacity: "1" } },
      },
      animation: {
        travel: "travel 2.4s cubic-bezier(.65,0,.35,1) .4s both",
        pop: "pop .35s ease-out both",
      },
    },
  },
  plugins: [],
} satisfies Config;
