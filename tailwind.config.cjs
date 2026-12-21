/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Neutrals follow the Ceramicry brand (warm cream and brown) instead of cold grey.
        gray: {
          50: "#FAF6F0",
          100: "#F3EBDD",
          200: "#E8D9BF",
          300: "#D9C3A0",
          400: "#A38B73",
          500: "#7E6552",
          600: "#6B4D3B",
          700: "#5C3D2C",
          800: "#4E3122",
          900: "#3A2418",
        },
        teal: {
          50: "#f0fdfa",
          100: "#ccfbf1",
          200: "#99f6e4",
          300: "#5eead4",
          400: "#2dd4bf",
          500: "#14b8a6",
          600: "#0d9488",
          700: "#0f766e",
          800: "#115e59",
          900: "#134e4a",
        },
      },
      fontFamily: {
        poppins: ["Poppins", "sans-serif"],
        Archivo: ["Archivo Narrow"]
      },
    },
  },
  plugins: [],
}
