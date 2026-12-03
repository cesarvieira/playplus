import type { FastifyServerOptions } from 'fastify';
import pino, { type Logger, type LoggerOptions } from 'pino';

import { env } from './env.ts';

export function isDevelopmentLogger(): boolean {
  return env.NODE_ENV === 'development';
}

// O que nunca pode chegar ao log: cabeçalhos com credencial e campos com segredo em objetos
// logados (`{ err }`, `{ user }`, corpo de job). O censor mantém a chave — dá para ver que havia
// um token, não qual.
export const LOG_REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-m2m-token"]',
  'res.headers["set-cookie"]',
  '*.password',
  '*.passwordHash',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.secret',
] as const;

const REDACTED = '[REDACTED]';

// O WebSocket autentica por `?token=` (limitação do browser) e a URL de mídia carrega o token
// assinado (ADR-007): a URL da requisição é segredo em parte. Sai do log com o valor censurado.
const SECRET_QUERY_PARAMS = /([?&](?:token|access_token|refresh_token|signature|sig)=)[^&#]*/gi;

export function sanitizeUrl(url: string): string {
  return url.replace(SECRET_QUERY_PARAMS, `$1${REDACTED}`);
}

interface LoggableRequest {
  method?: string;
  url?: string;
  hostname?: string;
  ip?: string;
}

function serializeRequest(request: LoggableRequest) {
  return {
    method: request.method,
    url: request.url === undefined ? undefined : sanitizeUrl(request.url),
    hostname: request.hostname,
    remoteAddress: request.ip,
  };
}

const SAFE_LOGGING: LoggerOptions = {
  redact: { paths: [...LOG_REDACT_PATHS], censor: REDACTED },
  serializers: { req: serializeRequest },
};

function createPinoOptions(): LoggerOptions {
  if (env.NODE_ENV === 'test') {
    return { level: 'silent' };
  }

  if (isDevelopmentLogger()) {
    return {
      ...SAFE_LOGGING,
      transport: {
        target: 'pino-pretty',
        options: {
          translateTime: 'HH:MM:ss',
          ignore: 'pid,hostname,reqId,req,res,responseTime',
          singleLine: true,
        },
      },
      hooks: {
        logMethod(inputArgs, method) {
          const message = inputArgs.find((arg): arg is string => typeof arg === 'string');

          if (message !== undefined && message.length === 0) {
            return;
          }

          method.apply(this, inputArgs);
        },
      },
    };
  }

  return SAFE_LOGGING;
}

export function createLoggerConfig(): FastifyServerOptions['logger'] {
  return createPinoOptions();
}

let infraLogger: Logger | undefined;

export function getInfraLogger(): Logger {
  if (!infraLogger) {
    infraLogger = pino(createPinoOptions());
  }

  return infraLogger;
}

export function createListenTextResolver(
  port: number,
  options?: { secure?: boolean },
): (address: string) => string {
  return (address) => {
    const protocol = options?.secure ? 'https' : 'http';

    if (address.includes('127.0.0.1') || address.includes('0.0.0.0')) {
      if (options?.secure) {
        return `API em ${protocol}://api.playplus.localhost:${port}/v1`;
      }

      return `API em ${protocol}://localhost:${port}`;
    }

    return `API em ${protocol}://${address}`;
  };
}
