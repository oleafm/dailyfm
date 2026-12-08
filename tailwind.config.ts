import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--canvas)",
        surface: "var(--surface)",
        ink: "var(--ink)",
        secondary: "var(--secondary)",
        muted: "var(--muted)",
        line: "var(--line)",
        card: "#ededed",
        accent: { DEFAULT: "var(--accent)", soft: "var(--accent-soft)" },
      },
      borderRadius: { panel: "var(--radius)" },
      fontFamily: { sans: ["var(--font)"] },
    },
  },
  plugins: [],
};

export default config;
