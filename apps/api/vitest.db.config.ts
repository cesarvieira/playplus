import { defineConfig, mergeConfig } from 'vitest/config';
import shared from '../../vitest.shared.node.ts';

// Suíte com Postgres REAL: PGlite em processo + as migrations de apps/api/drizzle. Só os
// `*.db.test.ts` — o mínimo que um dublê não prova (constraint, ON CONFLICT, cascata, migration
// aplicando). Todo o resto fica nos testes com dublê de `pnpm test`.
//
// Sem cobertura (é um recorte; o piso é medido na suíte completa) e com poucos workers: cada
// PGlite ocupa centenas de MB. Não herda o vitest.config.ts: o mergeConfig SOMA listas, e o
// `include` dos testes comuns viria junto.
const config = mergeConfig(
  shared,
  defineConfig({
    resolve: {
      conditions: ['development'],
    },
    test: {
      setupFiles: ['./src/test/setup-env.ts'],
      name: '@playplus/api (db)',
      coverage: { enabled: false },
      maxWorkers: 2,
      testTimeout: 60_000,
      hookTimeout: 60_000,
    },
  }),
);

// O mergeConfig soma o `include` do vitest.shared.node.ts (todos os testes); aqui ele é substituído.
config.test = { ...config.test, include: ['src/**/*.db.test.ts'] };

export default config;
