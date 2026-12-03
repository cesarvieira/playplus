import { describe, expect, it } from 'vitest';
import { ERROR_CODES } from '@playplus/shared';

import { getErrorMessage, getSessionExpiredMessage, resolveErrorMessage } from '../error-messages';

describe('getErrorMessage', () => {
  it('uses login override for unauthorized credentials', () => {
    expect(getErrorMessage(ERROR_CODES.UNAUTHORIZED, 'login')).toBe('E-mail ou senha incorretos.');
  });

  it('uses default message outside login context', () => {
    expect(getErrorMessage(ERROR_CODES.UNAUTHORIZED, 'default')).toBe(
      'Não autorizado. Faça login novamente.',
    );
  });

  it('maps validation errors', () => {
    expect(getErrorMessage(ERROR_CODES.VALIDATION_ERROR)).toBe(
      'Verifique os campos e tente novamente.',
    );
  });
});

describe('resolveErrorMessage', () => {
  it('falls back for unknown codes', () => {
    expect(resolveErrorMessage('UNKNOWN', 'default', 'Falhou')).toBe('Falhou');
  });

  it('resolves known error codes', () => {
    expect(resolveErrorMessage(ERROR_CODES.INVALID_TOKEN, 'default')).toBe(
      'Sessão expirada. Faça login novamente.',
    );
  });
});

describe('getSessionExpiredMessage', () => {
  it('returns session expired copy', () => {
    expect(getSessionExpiredMessage()).toBe('Sua sessão expirou. Faça login novamente.');
  });
});
