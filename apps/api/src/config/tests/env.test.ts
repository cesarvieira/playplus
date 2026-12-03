import { describe, expect, it } from 'vitest';

import { envSchema } from '../env.ts';

const SEGREDOS = {
  JWT_SECRET: 'jwt-secret-only-for-this-test-at-least-32-chars',
  MEDIA_TOKEN_SECRET: 'media-token-secret-only-for-this-test-at-least-32',
  DELEGATION_JWT_SECRET: 'delegation-secret-only-for-this-test-at-least-32',
  M2M_SERVICE_TOKEN: 'm2m-service-token-only-for-this-test-at-least-32',
};

function comSegredos(segredos: Record<string, string>) {
  return envSchema.safeParse({ ...process.env, ...segredos });
}

describe('envSchema — segredos distintos', () => {
  it('aceita os quatro segredos diferentes entre si', () => {
    expect(comSegredos(SEGREDOS).success).toBe(true);
  });

  it('reprova MEDIA_TOKEN_SECRET igual ao JWT_SECRET, apontando o campo repetido', () => {
    const resultado = comSegredos({ ...SEGREDOS, MEDIA_TOKEN_SECRET: SEGREDOS.JWT_SECRET });

    expect(resultado.success).toBe(false);
    const issue = resultado.error?.issues.find(i => i.path[0] === 'MEDIA_TOKEN_SECRET');
    expect(issue?.message).toContain('JWT_SECRET');
  });

  it('reprova M2M_SERVICE_TOKEN igual ao DELEGATION_JWT_SECRET', () => {
    const resultado = comSegredos({
      ...SEGREDOS,
      M2M_SERVICE_TOKEN: SEGREDOS.DELEGATION_JWT_SECRET,
    });

    expect(resultado.success).toBe(false);
    expect(resultado.error?.issues.some(i => i.path[0] === 'M2M_SERVICE_TOKEN')).toBe(true);
  });
});
