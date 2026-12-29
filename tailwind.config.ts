import type { Config } from "tailwindcss";

/** Colours mirror the custom properties in src/index.css. */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        snow: "#ffffff",
        mist: "#e6f0f8",
        sky: "#a9cdeb",
        ink: "#14204b",
        dim: "#4a5680",
        line: "rgba(20, 32, 75, 0.18)",
        red: "#c4183d",
        marigold: "#ffb416",
        green: "#1f7a4c",
      },
      fontFamily: { sans: ['"Anek Latin"', "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
} satisfies Config;
