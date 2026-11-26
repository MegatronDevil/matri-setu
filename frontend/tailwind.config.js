/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#EEF4FF',
          100: '#D9E8FF',
          500: '#1E5AA8',
          600: '#1A4F96',
          700: '#153F7A',
          DEFAULT: '#1E5AA8',
        },
        secondary: {
          50: '#E8FAF9',
          500: '#159A91',
          600: '#12877F',
          DEFAULT: '#159A91',
        },
        accent: {
          50: '#FEF0F0',
          500: '#E87575',
          DEFAULT: '#E87575',
        },
        healthcare: {
          bg: '#F6F8FB',
          card: '#FFFFFF',
          border: '#E2E8F0',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.12), 0 2px 4px rgba(0,0,0,0.06)',
      }
    },
  },
  plugins: [],
};
