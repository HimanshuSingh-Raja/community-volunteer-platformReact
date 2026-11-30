/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    "./src/pages/**/*.{js,jsx,mdx}",
    "./src/components/**/*.{js,jsx,mdx}",
    "./src/app/**/*.{js,jsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: "#eef2ff",
          100: "#e0e7ff",
          200: "#c7d2fe",
          300: "#a5b4fc",
          400: "#818cf8",
          500: "#6366f1",
          600: "#4f46e5",
          700: "#4338ca",
          800: "#3730a3",
          900: "#312e81",
          950: "#1e1b4b",
        },
        primary: {
          DEFAULT: "#4338CA", // Royal Indigo
          dark: "#312E81",
          light: "#6366F1",
          50: "#eef2ff",
          100: "#e0e7ff",
          600: "#4f46e5",
          700: "#4338ca",
          800: "#3730a3",
          900: "#312e81",
        },
        accent: {
          DEFAULT: "#0D9488", // Vibrant Teal
          hover: "#0F766E",
          light: "#F0FDFA",
          50: "#f0fdfa",
          100: "#ccfbf1",
          500: "#14b8a6",
          600: "#0d9488",
        },
        neutral: {
          bg: "#F8FAFC",
          card: "#FFFFFF",
          border: "#E2E8F0",
        },
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        subtle: "0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 1px 2px 0 rgba(15, 23, 42, 0.03)",
        card: "0 4px 12px -2px rgba(67, 56, 202, 0.08), 0 2px 6px -1px rgba(15, 23, 42, 0.04)",
        elevated: "0 12px 24px -4px rgba(49, 46, 129, 0.12), 0 4px 8px -2px rgba(15, 23, 42, 0.05)",
        glow: "0 0 24px -3px rgba(67, 56, 202, 0.25)",
      },
    },
  },
  plugins: [],
};

module.exports = config;
