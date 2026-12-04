import { Writable } from 'node:stream';

import pino from 'pino';
import { describe, expect, it } from 'vitest';

import { LOG_REDACT_PATHS, sanitizeUrl } from '../logger.ts';

function capturar(): { stream: Writable; linhas: () => Record<string, unknown>[] } {
  const brutas: string[] = [];
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      brutas.push(String(chunk));
      callback();
    },
  });
  return { stream, linhas: () => brutas.map(linha => JSON.parse(linha) as Record<string, unknown>) };
}

describe('sanitizeUrl', () => {
  it('censura o token do WebSocket na query', () => {
    expect(sanitizeUrl('/v1/ws?token=eyJhbGciOi.abc.def')).toBe('/v1/ws?token=[REDACTED]');
  });

  it('censura todos os parâmetros secretos e preserva os demais', () => {
    expect(sanitizeUrl('/media/x.m3u8?q=1&signature=abc&access_token=zzz#frag')).toBe(
      '/media/x.m3u8?q=1&signature=[REDACTED]&access_token=[REDACTED]#frag',
    );
  });

  it('não mexe em URL sem segredo', () => {
    expect(sanitizeUrl('/v1/videos?page=2&limit=20')).toBe('/v1/videos?page=2&limit=20');
  });
});

describe('LOG_REDACT_PATHS', () => {
  it('censura cabeçalhos de credencial e campos de segredo', () => {
    const { stream, linhas } = capturar();
    const logger = pino({ redact: { paths: [...LOG_REDACT_PATHS], censor: '[REDACTED]' } }, stream);

    logger.info({
      req: { headers: { authorization: 'Bearer abc', cookie: 'refresh=xyz', accept: 'json' } },
      res: { headers: { 'set-cookie': 'refresh=novo' } },
      user: { email: 'a@b.c', password: 'segredo' },
    });

    const [linha] = linhas();
    const texto = JSON.stringify(linha);
    expect(texto).not.toContain('Bearer abc');
    expect(texto).not.toContain('refresh=xyz');
    expect(texto).not.toContain('refresh=novo');
    expect(texto).not.toContain('segredo');
    expect(texto).toContain('a@b.c');
    expect(texto).toContain('json');
  });
});
