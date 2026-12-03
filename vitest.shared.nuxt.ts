import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'nuxt',
    environmentOptions: {
      nuxt: {
        domEnvironment: 'happy-dom',
      },
    },
    pool: 'forks',
    // Mesma contenção do vitest.shared.node.ts: com os cinco pacotes rodando juntos (`turbo run test`),
    // o setupNuxt() do ambiente de teste passou dos 10s padrão de hook e derrubou 12 arquivos do web.
    testTimeout: 15_000,
    hookTimeout: 60_000,
    coverage: {
      enabled: true,
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      reportOnFailure: true,
      exclude: ['**/tests/**', '**/*.config.ts', 'sentry.client.config.ts'],
      // PISO, não meta: nunca baixe um número para o gate passar. Código novo sem teste derruba a
      // cobertura — a resposta é o teste, ou um exclude com o porquê escrito aqui.
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 70,
        statements: 80,
      },
    },
    include: ['app/**/tests/**/*.{test,spec}.ts'],
  },
});
