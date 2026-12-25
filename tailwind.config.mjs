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
        accent: v('accent'), bar: v('bar'), lit: v('lit'), 'series-a': v('series-a'), 'series-b': v('series-b'), danger: v('danger'),
        // The sky band is the same in both themes. Star gold is kept for activity.
        sky: { DEFAULT: '#0b0d14', raised: '#151922', line: '#262b38', control: '#5f687d', text: '#eef0f5', muted: '#a3a9b8' },
        star: '#ffcb52',
      },
    },
  },
};
export default config;
