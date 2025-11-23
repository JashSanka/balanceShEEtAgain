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
        primary: '#006E6D',
        accent: '#8FD3C7',
        bg: '#F6FBF9',
        soft: '#F9F6F2',
        warn: '#FFC857',
        'text-strong': '#0F172A',
      },
    },
  },
  plugins: [],
}
