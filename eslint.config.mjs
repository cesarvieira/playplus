import { defineConfig } from 'eslint/config';
import baseConfig from './eslint.shared.mjs';

export default defineConfig(
  {
    ignores: [
      'forja/**',
      '.tmp/**',
      'apps/**',
      'packages/**',
      '.agents/**',
      'docs/**',
      '**/*.md',
      '**/*.{yml,yaml}',
      'pnpm-lock.yaml',
    ],
  },
  ...baseConfig,
);
