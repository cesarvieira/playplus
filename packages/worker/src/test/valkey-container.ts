import { GenericContainer, type StartedTestContainer } from 'testcontainers';

// globalSetup dos testes `*.int.test.ts`: um Valkey DE VERDADE (a mesma imagem do compose) num
// contêiner descartável, porta livre. Roda antes dos workers do vitest, então o VALKEY_URL
// exportado aqui chega ao env de teste (o setup-env usa `??=` e não o sobrescreve).
let container: StartedTestContainer | undefined;

export async function setup(): Promise<void> {
  container = await new GenericContainer('valkey/valkey:8-alpine').withExposedPorts(6379).start();
  process.env.VALKEY_URL = `redis://${container.getHost()}:${container.getMappedPort(6379)}`;
}

export async function teardown(): Promise<void> {
  await container?.stop();
}
