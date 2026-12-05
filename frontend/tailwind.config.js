/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ocean: {
          deep: '#15324B',
          primary: '#087ECA',
          sky: '#38BDF8',
          mist: '#DFF4FF',
          ice: '#F4FAFE',
        },
        brand: {
          50: '#F4FAFE',
          100: '#DFF4FF',
          200: '#BAE6FD',
          300: '#7DD3FC',
          400: '#38BDF8',
          500: '#0EA5E9',
          600: '#087ECA',
          700: '#0369A1',
          800: '#0B4F82',
          900: '#15324B',
          950: '#0B1D2E',
        },
        status: {
          good: '#059669',
          warning: '#F59E0B',
          error: '#EF4444',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 4px 18px -2px rgba(5, 150, 105, 0.06), 0 2px 6px -1px rgba(31, 41, 55, 0.04)',
        'card-hover': '0 10px 24px -4px rgba(5, 150, 105, 0.10), 0 4px 10px -2px rgba(31, 41, 55, 0.05)',
      }
    },
  },
  plugins: [],
};
