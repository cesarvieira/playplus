import { ERROR_CODES } from '../enums/error-code.js';
import type { ErrorCode } from '../enums/error-code.js';

export class UserNotFoundError extends Error {
  readonly code: ErrorCode = ERROR_CODES.USER_NOT_FOUND;

  constructor(message = 'Usuário não encontrado') {
    super(message);
    this.name = 'UserNotFoundError';
  }
}
