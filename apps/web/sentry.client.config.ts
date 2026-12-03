import * as Sentry from '@sentry/nuxt';
import { useRuntimeConfig } from 'nuxt/app';

// Sentry do navegador. Sem NUXT_PUBLIC_SENTRY_DSN fica desligado (dev, teste). release = a versão
// da imagem (NUXT_PUBLIC_SENTRY_RELEASE), sem dado pessoal e sem tracing — mesmas escolhas da api
// e do worker. O lado SSR (Nitro) ainda não reporta: exige `node --import` do
// .output/server/sentry.server.config.mjs na imagem — entra junto com o Dockerfile de produção.
const { sentry } = useRuntimeConfig().public;

if (sentry.dsn) {
  Sentry.init({
    dsn: sentry.dsn,
    environment: sentry.environment,
    release: sentry.release || undefined,
    sendDefaultPii: false,
    tracesSampleRate: 0,
  });
}
