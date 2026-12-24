import next from 'eslint-config-next/core-web-vitals';

const config = [
  { ignores: ['.next/**', 'node_modules/**', 'data/**'] },
  ...next,
  // Avatars come from GitHub's own image CDN at the right size already, and
  // next/image would use up the free image-optimization allowance.
  { rules: { '@next/next/no-img-element': 'off' } },
];
export default config;
