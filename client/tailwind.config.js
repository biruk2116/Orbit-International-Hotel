/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070F1F',
          900: '#0B162C',
          800: '#112240',
          700: '#1B3159',
          600: '#274375',
        },
        ivory: {
          50: '#FCFBF8',
          100: '#FAF8F5',
          200: '#F3EFE7',
          300: '#E8E1D5',
          400: '#D8CEBD',
        },
        gold: {
          200: '#F3E3B6',
          300: '#E6CA82',
          400: '#DAB75F',
          500: '#C8A253',
          600: '#B08A3E',
          700: '#8F6D2C',
        },
        charcoal: {
          900: '#16181D',
          800: '#232730',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      boxShadow: {
        luxury: '0 8px 30px -10px rgba(11, 22, 44, 0.08)',
        'luxury-lg': '0 20px 50px -15px rgba(11, 22, 44, 0.14)',
      },
    },
  },
  plugins: [],
};
