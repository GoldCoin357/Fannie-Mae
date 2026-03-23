/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        fannie: {
          blue: '#003B5C',
          lightblue: '#0077B6',
          teal: '#00A9A5',
          green: '#00843D',
          red: '#C8102E',
          gold: '#FFB81C',
          gray: '#53565A',
        },
      },
    },
  },
  plugins: [],
}
