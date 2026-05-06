// Tailwind CSS v3 configuration for the Chess Move Predictor frontend

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      colors: {
        board: {
          light: "#f0d9b5",
          dark: "#b58863",
        },
        brand: {
          50:  "#f0f4ff",
          100: "#dde5ff",
          500: "#4f63d2",
          600: "#3e4eb8",
          700: "#2d3a9e",
        },
      },
    },
  },
  plugins: [],
};
