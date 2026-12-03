import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';

import type * as schema from './schema.ts';

// O tipo que os repositórios recebem: o banco do drizzle com o schema do Play+, sem amarrar a um
// driver. Em produção é o postgres-js (client.ts); nos testes `*.db.test.ts` é o PGlite — o
// mesmo Postgres, em processo, com as migrations reais.
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
