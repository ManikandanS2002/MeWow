/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./App.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        accent: "var(--accent-color)",
        surface: {
          DEFAULT: "rgba(18, 20, 28, 0.72)",
          elevated: "rgba(28, 31, 44, 0.82)",
          border: "rgba(255, 255, 255, 0.12)",
        },
        canvas: "#090B10",
      },
    },
  },
  plugins: [],
};
