import { ERROR_CODES } from '../enums/error-code.js';
import type { ErrorCode } from '../enums/error-code.js';

export class ForbiddenError extends Error {
  readonly code: ErrorCode = ERROR_CODES.FORBIDDEN;

  constructor(message = 'Acesso negado') {
    super(message);
    this.name = 'ForbiddenError';
  }
}
