/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cargo: {
          navy: "#0A192F",
          "navy-light": "#1E293B",
          blue: "#2563EB",
          "blue-hover": "#1D4ED8",
          "blue-subtle": "#EFF6FF",
          "blue-card": "#F8FAFC",
          surface: "#F0F7FF",
          border: "#E2E8F0"
        }
      }
    },
  },
  plugins: [],
}
