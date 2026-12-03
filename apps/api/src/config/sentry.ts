import * as Sentry from '@sentry/node';

import { env } from './env.ts';

// Sentry da API. Sem SENTRY_DSN fica desligado (dev, teste). Três escolhas:
//   · release = SENTRY_RELEASE (o sha ou a tag da imagem) — erro de produção aponta a versão;
//   · sendDefaultPii = false — IP, cookie e cabeçalhos do usuário não saem da máquina;
//   · só erro, sem tracing — projeto pessoal, sem custo de performance monitoring.
let initialized = false;

export function initSentry(): void {
  if (initialized || !env.SENTRY_DSN) {
    return;
  }

  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    release: env.SENTRY_RELEASE,
    sendDefaultPii: false,
    tracesSampleRate: 0,
  });

  initialized = true;
}

export function captureUnhandledError(error: unknown, context: { method: string; route: string }): void {
  if (!initialized) {
    return;
  }

  Sentry.withScope((scope) => {
    scope.setTag('component', 'api');
    scope.setTag('route', `${context.method} ${context.route}`);
    Sentry.captureException(error);
  });
}

export async function flushSentry(timeoutMs = 2000): Promise<void> {
  if (!initialized) {
    return;
  }

  await Sentry.flush(timeoutMs);
}
