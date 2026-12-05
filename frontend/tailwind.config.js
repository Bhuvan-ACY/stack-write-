/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'primary-black': '#1A1A1A',
        canvas: '#F5F0E8',
        surface: '#FDF8F8',
        'surface-low': '#F7F3F2',
        'surface-high': '#EBE7E6',
        'surface-highest': '#E5E2E1',
        ink: '#1C1B1B',
        'ink-muted': '#615E58',
        'action-green': '#28A745',
        'action-blue': '#0055FF',
        'hazard-red': '#E63B2E',
        'accent-yellow': '#FFCC00',
        'error-bg': '#FFDAD6',
        'error-ink': '#BA1A1A',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        none: '0px',
        DEFAULT: '0px',
        full: '9999px',
      },
      boxShadow: {
        'brutal-md': '6px 6px 0px #1A1A1A',
        'brutal-sm': '3px 3px 0px #1A1A1A',
        'brutal-pressed': '0px 0px 0px #1A1A1A',
        'brutal-blue': '6px 6px 0px #0055FF',
        'brutal-yellow': '6px 6px 0px #FFCC00',
      },
      borderWidth: {
        3: '3px',
        4: '4px',
      },
    },
  },
  plugins: [],
};
