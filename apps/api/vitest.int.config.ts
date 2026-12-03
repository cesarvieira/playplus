import { defineConfig, mergeConfig } from 'vitest/config';
import shared from '../../vitest.shared.node.ts';

// Suíte de INTEGRAÇÃO: Valkey e BullMQ reais, num contêiner (testcontainers) — precisa de Docker.
// Só os `*.int.test.ts`: o que um dublê não prova da fila (dedupe por jobId, contrato de nome de
// fila e de job entre api e worker). Roda no modo completo da forja (etapa `testes-integracao`).
const config = mergeConfig(
  shared,
  defineConfig({
    resolve: {
      conditions: ['development'],
    },
    test: {
      name: '@playplus/api (int)',
      globalSetup: ['./src/test/valkey-container.ts'],
      setupFiles: ['./src/test/setup-env.ts'],
      coverage: { enabled: false },
      maxWorkers: 1,
      testTimeout: 60_000,
      hookTimeout: 120_000,
    },
  }),
);

// O mergeConfig soma o `include` do vitest.shared.node.ts (todos os testes); aqui ele é substituído.
config.test = { ...config.test, include: ['src/**/*.int.test.ts'] };

export default config;
