import type { HealthCheckStatus } from '../enums/health-check-status.js';
import type { HealthStatus } from '../enums/health-status.js';

export interface HealthResponseDto {
  status: HealthStatus;
  /** A versão no ar (tag da imagem, ex.: v2026.12.0). O deploy confere este campo. `dev` fora da imagem. */
  version: string;
  timestamp: string;
  checks: {
    database: HealthCheckStatus;
    valkey: HealthCheckStatus;
  };
}
