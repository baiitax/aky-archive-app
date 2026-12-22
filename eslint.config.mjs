import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const config = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      '@next/next/no-css-tags': 'off',
    },
  },
  {
    ignores: [
      'node_modules/**',
      '.next/**',
      'public/**',
      'scripts/**',
      'src/lib/generated/**',
      'supabase/**',
      'next-env.d.ts',
    ],
  },
];

export default config;
