/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f4f6f7',
          100: '#e3e8ea',
          600: '#2b4a52',
          700: '#213a41',
          900: '#152730',
        },
      },
    },
  },
  plugins: [],
}
