/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#FAF9F6",
        surface: "#FFFFFF",
        mutedSurface: "#F3F1EB",
        hairline: "#E5E2DA",
        navy: {
          DEFAULT: "#0F1F3D",
          800: "#172B4F",
          700: "#243B64",
          600: "#3B5279",
          50: "#F1F4F9",
        },
        emeraldBrand: {
          DEFAULT: "#0D7A5F",
          dark: "#095C47",
          light: "#ECFDF5",
          border: "#A7F3D0",
        },
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Tamil"',
          "system-ui",
          "sans-serif",
        ],
        serif: ['"Newsreader"', "Georgia", "serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 31, 61, 0.04), 0 8px 24px -6px rgba(15, 31, 61, 0.06)",
        elevated: "0 4px 12px rgba(15, 31, 61, 0.06), 0 20px 44px -12px rgba(15, 31, 61, 0.10)",
      },
    },
  },
  plugins: [],
};
