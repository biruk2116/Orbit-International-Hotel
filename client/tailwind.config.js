/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          main: 'var(--bg-main)',
          secondary: 'var(--bg-secondary)',
          card: 'var(--bg-card)',
        },
        content: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
        },
        accent: {
          DEFAULT: 'var(--accent-primary)',
          hover: 'var(--accent-hover)',
        },
        line: {
          DEFAULT: 'var(--border-color)',
        },
        navy: {
          950: '#101114',
          900: '#181A20',
          800: '#20232B',
          700: '#30343D',
          600: '#3F4552',
        },
        ivory: {
          50: '#FFFFFF',
          100: '#FAF9F6',
          200: '#F3F1EC',
          300: '#E5E7EB',
          400: '#CBD5E1',
        },
        gold: {
          200: '#EFE0C4',
          300: '#E3C38B',
          400: '#D4AF72',
          500: '#B8965A',
          600: '#A07F45',
          700: '#856735',
        },
        charcoal: {
          900: '#181A20',
          800: '#20232B',
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'Arial', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        luxury: '0 8px 28px -12px rgba(16, 17, 20, 0.12)',
        'luxury-lg': '0 20px 44px -16px rgba(16, 17, 20, 0.22)',
      },
    },
  },
  plugins: [],
};
