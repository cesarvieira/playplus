import { defineConfig, mergeConfig } from 'vitest/config';
import shared from '../../vitest.shared.node.ts';

export default mergeConfig(
  shared,
  defineConfig({
    resolve: {
      conditions: ['development'],
    },
    test: {
      name: '@playplus/api',
      setupFiles: ['./src/test/setup-env.ts'],
      // Postgres real (PGlite) e Valkey real (testcontainers) têm suítes próprias:
      // vitest.db.config.ts e vitest.int.config.ts.
      exclude: ['**/node_modules/**', '**/*.db.test.ts', '**/*.int.test.ts'],
    },
  }),
);
