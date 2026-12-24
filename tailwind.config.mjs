/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

const config = {
  content: ['./app/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-text)', 'system-ui', 'sans-serif'],
      },
      colors: {
        paper: v('paper'), panel: v('panel'), ink: v('ink'), muted: v('muted'), line: v('line'),
        accent: v('accent'), 'series-a': v('series-a'), 'series-b': v('series-b'), danger: v('danger'),
        // The sky band is the same in both themes.
        sky: { DEFAULT: '#131D4A', raised: '#1E2A62', line: '#35427F', text: '#EAEEFC', muted: '#A9B4DC' },
        star: { DEFAULT: '#FFCB52', bright: '#FFD978' },
      },
    },
  },
};
export default config;
