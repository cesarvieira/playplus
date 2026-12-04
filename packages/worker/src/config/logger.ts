import { createRequire } from 'node:module';

import pino, { type Logger } from 'pino';

import { env } from './env.ts';

const require = createRequire(import.meta.url);

function isDevelopmentLogger(): boolean {
  return env.NODE_ENV === 'development';
}

// Campos com segredo em objetos logados (erro do driver com a connection string, payload de job).
const REDACT = {
  paths: ['*.password', '*.token', '*.secret', '*.accessKeyId', '*.secretAccessKey', '*.connectionString'],
  censor: '[REDACTED]',
};

function createDevelopmentLogger(): Logger {
  const pinoPretty = require('pino-pretty') as (options: {
    translateTime: string;
    ignore: string;
    singleLine: boolean;
  }) => NodeJS.WritableStream;

  return pino(
    {
      redact: REDACT,
      hooks: {
        logMethod(inputArgs, method) {
          const message = inputArgs.find((arg): arg is string => typeof arg === 'string');

          if (message !== undefined && message.length === 0) {
            return;
          }

          method.apply(this, inputArgs);
        },
      },
    },
    pinoPretty({
      translateTime: 'HH:MM:ss',
      ignore: 'pid,hostname',
      singleLine: true,
    }),
  );
}

let loggerInstance: Logger | undefined;

function getLogger(): Logger {
  if (!loggerInstance) {
    if (env.NODE_ENV === 'test') {
      loggerInstance = pino({ level: 'silent' });
    } else {
      loggerInstance = isDevelopmentLogger() ? createDevelopmentLogger() : pino({ redact: REDACT });
    }
  }

  return loggerInstance;
}

export const logger = getLogger();
