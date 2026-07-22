/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        char: {
          950: "#0E1613",
          900: "#14201C",
          800: "#1C2D26",
          700: "#283D33",
          600: "#3A5447",
        },
        paper: "#F6F0E4",
        marigold: {
          400: "#F0A050",
          500: "#E8893A",
          600: "#C96E28",
        },
        moss: {
          400: "#7B9B7D",
          500: "#5C7A5E",
          600: "#456348",
        },
        clay: {
          400: "#B16C56",
          500: "#9B5340",
          600: "#7E4232",
        },
      },
      fontFamily: {
        display: ["Outfit", "sans-serif"],
        body: ["Plus Jakarta Sans", "sans-serif"],
      },
      animation: {
        "slide-in": "slide-in 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "fade-up": "fade-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "pulse-dot": "pulse-dot 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
      keyframes: {
        "slide-in": {
          "0%": { transform: "translateX(100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        "fade-up": {
          "0%": { transform: "translateY(12px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "pulse-dot": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.5", transform: "scale(1.4)" },
        },
      },
    },
  },
  plugins: [],
}
