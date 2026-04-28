{import('tailwindcss').Config}

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        nobet: {
          dark: '#0B0E14',
          card: '#151A22',
          green: '#10B981',
        }
      }
    },
  },
  plugins: [],
}