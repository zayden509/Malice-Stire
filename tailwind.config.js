/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#0b0b10", 900: "#0b0b10", 800: "#121219", 700: "#1a1a23", 600: "#24242f", 500: "#2f2f3b" },
        brand: { DEFAULT: "#7b4dff", 400: "#9a75ff", 500: "#7b4dff", 600: "#6532f0", 700: "#4f22c9" },
        hot: "#f0365a",
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
