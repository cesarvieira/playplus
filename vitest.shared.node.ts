import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // O padrão do vitest são 5s, e isso reprova por CONTENÇÃO, não por defeito:
    // rodando os cinco pacotes ao mesmo tempo (`turbo run test`), um teste de
    // mocks puros levou 6535ms só no `await import` dinâmico e caiu — o mesmo
    // teste passa em 200ms quando o pacote roda sozinho. Teste que só falha
    // quando a máquina está ocupada não mede o código: mede a CPU.
    testTimeout: 15_000,
    // O mesmo vale para beforeAll/beforeEach (montar o Fastify com os plugins): 10s padrão caía
    // sob a mesma contenção — `auth.routes.rate-limit.test.ts` reprovou assim na suíte paralela.
    hookTimeout: 30_000,
    coverage: {
      enabled: true,
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      reportOnFailure: true,
      // Pontos de entrada (sobem processo, leem env de verdade) e utilitários de teste.
      exclude: [
        '**/tests/**',
        'src/test/**',
        'src/index.ts',
        'src/server.ts',
        '**/seed/run.ts',
        'src/infra/database/migrate.ts',
        '**/*.config.ts',
      ],
      // PISO, não meta: nunca baixe um número para o gate passar. Código novo sem teste derruba a
      // cobertura — a resposta é o teste, ou um exclude com o porquê escrito aqui.
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 70,
        statements: 80,
      },
    },
    include: ['src/**/*.{test,spec}.ts'],
  },
});
