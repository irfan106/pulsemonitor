/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Public Sans Variable"', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', '"Cascadia Mono"', 'Consolas', 'Menlo', 'monospace'],
      },
      colors: {
        canvas: '#F4F6FC',
        line: { DEFAULT: '#E2E7F2', strong: '#C3CBDD' },
        ink: '#131C3D',
        muted: '#56607F',
        accent: { DEFAULT: '#2454E6', dark: '#1A40BD', soft: '#E8EEFF' },
        critical: { DEFAULT: '#C0241C', mark: '#D93328', soft: '#FDEBEA' },
        warn: { DEFAULT: '#8F5400', mark: '#F2A516', soft: '#FFF3D6' },
        ok: { DEFAULT: '#13784A', mark: '#1FA866', soft: '#E3F6EC' },
        highlight: '#FFE27A',
      },
    },
  },
  plugins: [],
};
