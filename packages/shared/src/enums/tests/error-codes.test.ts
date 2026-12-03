import { describe, expect, it } from 'vitest';

import { ERROR_CODES } from '../error-code.ts';
import * as shared from '../../index.ts';

// O contrato de erro do Play+: todo `error.code` que a API devolve sai daqui, e web, admin e
// worker o consomem pelo mesmo objeto. O padrão é inglês, SUJEITO_ESTADO em maiúsculas
// (VIDEO_NOT_FOUND, JOB_ALREADY_QUEUED, RATE_LIMITED) — nunca português nem frase.
describe('ERROR_CODES', () => {
  const entradas = Object.entries(ERROR_CODES);

  it('tem chave igual ao valor (o código trafega como string, sem tradução)', () => {
    for (const [chave, valor] of entradas) {
      expect(valor).toBe(chave);
    }
  });

  it('segue o padrão em inglês, maiúsculas separadas por _', () => {
    for (const [chave] of entradas) {
      expect(chave).toMatch(/^[A-Z]+(_[A-Z]+)*$/);
    }
  });

  it('não repete valor', () => {
    const valores = entradas.map(([, valor]) => valor);
    expect(new Set(valores).size).toBe(valores.length);
  });

  it('todo erro exportado pelo shared carrega um código do contrato', () => {
    const codigos = new Set<string>(Object.values(ERROR_CODES));
    const classes = Object.entries(shared).filter(
      ([nome, valor]) => nome.endsWith('Error') && typeof valor === 'function',
    ) as [string, new () => Error & { code?: unknown }][];

    expect(classes.length).toBeGreaterThan(0);
    for (const [nome, Classe] of classes) {
      const instancia = new Classe();
      expect(codigos.has(String(instancia.code)), `${nome}.code = ${String(instancia.code)}`).toBe(true);
    }
  });
});
