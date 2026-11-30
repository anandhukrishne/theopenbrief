/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          crimson: '#D60B19',
          crimsonHover: '#B30915',
          cobalt: '#003A9F',
          teal: '#009FAF',
          ice: '#E6EBF6',
          silver: '#D3D5D7',
        },
        red: {
          50: '#FDF2F3',
          100: '#FCE6E8',
          200: '#F9C9CE',
          300: '#F49DA6',
          400: '#EC5867',
          500: '#DF2435',
          600: '#D60B19',
          700: '#B30915',
          800: '#940B15',
          900: '#7B0E17',
          950: '#440409',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', '"Plus Jakarta Sans"', 'Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        mono: ['var(--font-mono)', '"JetBrains Mono"', '"SFMono-Regular"', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}
