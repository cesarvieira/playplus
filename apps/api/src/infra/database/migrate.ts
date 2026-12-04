import { fileURLToPath } from 'node:url';

import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

import { waitFor } from '@playplus/shared';

// One-shot de produção: aplica as migrations de apps/api/drizzle e sai. É o comando do serviço
// `migrate` do docker-compose.prod.yml, que roda ANTES da api (depends_on: completed_successfully).
//
// Não usa o env.ts da api de propósito: o migrate precisa só do DATABASE_URL, e exigir JWT,
// storage e o resto aqui faria um deploy falhar por variável que a migration não usa. Também não
// usa o drizzle-kit, que é devDependency e não entra na imagem.
//
// O mesmo caminho relativo serve em src/ (dev) e em dist/ (imagem): os dois estão a três níveis
// de apps/api.
const MIGRATIONS = fileURLToPath(new URL('../../../drizzle', import.meta.url));

const url = process.env.DATABASE_URL;
if (!url) {
  process.stderr.write('DATABASE_URL ausente — nada a migrar.\n');
  process.exit(2);
}

const sql = postgres(url, { max: 1, onnotice: () => undefined });

try {
  await waitFor('PostgreSQL', () => sql`SELECT 1`, {
    attempts: 15,
    onRetry: ({ attempt, delayMs }) =>
      process.stdout.write(`PostgreSQL ainda não respondeu (tentativa ${attempt}); de novo em ${delayMs}ms\n`),
  });
  await migrate(drizzle(sql), { migrationsFolder: MIGRATIONS });
  process.stdout.write('Migrations aplicadas.\n');
} catch (error) {
  process.stderr.write(`Falha ao migrar: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
