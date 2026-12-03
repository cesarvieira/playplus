import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

import type { Database } from '#infra/database/database';
import * as schema from '#infra/database/schema';

const MIGRATIONS = fileURLToPath(new URL('../../drizzle', import.meta.url));

export interface TestDatabase {
  db: Database;
  close: () => Promise<void>;
}

/**
 * Um Postgres de verdade, em processo e descartável, com as MESMAS migrations de produção
 * (`apps/api/drizzle/`). Cada chamada devolve um banco novo e isolado — sem Docker.
 *
 * Só para os testes `*.db.test.ts`, que existem para o que um dublê não prova: constraint,
 * ON CONFLICT, cascata, a migration aplicando num banco vazio. O resto fica com dublê.
 */
export async function createTestDatabase(): Promise<TestDatabase> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return { db, close: () => client.close() };
}
