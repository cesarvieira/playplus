import { ERROR_CODES } from '../enums/error-code.js';
import type { ErrorCode } from '../enums/error-code.js';

export class CategoryAlreadyExistsError extends Error {
  readonly code: ErrorCode = ERROR_CODES.CATEGORY_ALREADY_EXISTS;

  constructor(message = 'Categoria já existe') {
    super(message);
    this.name = 'CategoryAlreadyExistsError';
  }
}
