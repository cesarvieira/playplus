import { z } from 'zod';

const booleanFromEnv = z.enum(['true', 'false']).transform(value => value === 'true');

const optionalNonEmptyString = z.preprocess(
  value => (value === '' || value === undefined ? undefined : value),
  z.string().min(1).optional(),
);

const DISTINCT_SECRETS = [
  'JWT_SECRET',
  'MEDIA_TOKEN_SECRET',
  'DELEGATION_JWT_SECRET',
  'M2M_SERVICE_TOKEN',
] as const;

export const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1)
    .refine(value => value.startsWith('postgresql://'), {
      message: 'Must start with postgresql://',
    }),
  VALKEY_URL: z
    .string()
    .min(1)
    .refine(value => value.startsWith('redis://'), {
      message: 'Must start with redis://',
    }),
  STORAGE_ENDPOINT: z.url(),
  STORAGE_BUCKET: z.string().min(1),
  STORAGE_ACCESS_KEY: z.string().min(1),
  STORAGE_SECRET_KEY: z.string().min(1),
  STORAGE_REGION: z.string().min(1),
  CDN_BASE_URL: z.url().default('http://localhost:8080/media'),
  PRESIGNED_UPLOAD_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
  // Token de acesso à mídia (ADR-007) — secret compartilhado com o gate de entrega.
  MEDIA_TOKEN_SECRET: z.string().min(32),
  MEDIA_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(600),
  JWT_SECRET: z.string().min(32),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive(),
  JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().positive(),
  ADMIN_SEED_EMAIL: z.email(),
  ADMIN_SEED_PASSWORD: z.string().min(1),
  API_PORT: z.coerce.number().int().min(1).max(65535),
  API_HOST: z.string().min(1),
  NODE_ENV: z.enum(['development', 'production', 'test']),
  COOKIE_SECURE: booleanFromEnv,
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']),
  COOKIE_DOMAIN: optionalNonEmptyString,
  M2M_SERVICE_TOKEN: z.string().min(32),
  DELEGATION_JWT_SECRET: z.string().min(32),
  DELEGATION_JWT_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  CORS_ADMIN_ORIGIN: z.preprocess(
    value => (value === '' || value === undefined ? undefined : value),
    z.url().optional(),
  ),
  VIDEO_STALE_MINUTES: z.coerce.number().int().positive().default(120),
  SENTRY_DSN: z.preprocess(
    value => (value === '' || value === undefined ? undefined : value),
    z.url().optional(),
  ),
  SENTRY_RELEASE: optionalNonEmptyString,
}).superRefine((value, ctx) => {
  // Cada segredo assina uma coisa diferente. Se dois forem iguais, quem tem um token de um tipo
  // forja o outro (um access token vira token de mídia, um token de delegação vira sessão).
  const vistos = new Map<string, string>();
  for (const chave of DISTINCT_SECRETS) {
    const outra = vistos.get(value[chave]);
    if (outra !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: [chave],
        message: `precisa ser diferente de ${outra} — gere um segredo próprio`,
      });
    }
    vistos.set(value[chave], chave);
  }
});

type Env = z.infer<typeof envSchema>;

function formatEnvErrors(error: z.ZodError): string {
  const lines = error.issues.map((issue) => {
    const field = issue.path.join('.') || 'unknown';
    return `  ${field}: ${issue.message}`;
  });

  return ['Variáveis de ambiente inválidas ou ausentes:', ...lines].join('\n');
}

function parseEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (result.success) {
    return result.data;
  }

  process.stderr.write(`${formatEnvErrors(result.error)}\n`);
  process.exit(1);
}

export const env = parseEnv();
