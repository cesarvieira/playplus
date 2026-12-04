import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { assertValidStatusTransition, VIDEO_STATUS, type VideoStatus } from '@playplus/shared';

// RN-V01 provada contra os casos da skill de negócio, não contra exemplos escritos aqui: mudar a
// regra é mudar .agents/skills/negocio/casos/video-status.json (e a fonte dele), nunca só o código.
interface Caso {
  id: string;
  de: VideoStatus;
  para: VideoStatus;
  permitida: boolean;
  porque: string;
}

const arquivo = new URL('../../../../../../../.agents/skills/negocio/casos/video-status.json', import.meta.url);
const { casos } = JSON.parse(readFileSync(arquivo, 'utf8')) as { casos: Caso[] };

describe('RN-V01 — transições de status do vídeo (casos da skill de negócio)', () => {
  it.each(casos)('$id $de → $para: $porque', ({ de, para, permitida }) => {
    const transicao = () => assertValidStatusTransition(de, para);

    if (permitida) {
      expect(transicao).not.toThrow();
    } else {
      expect(transicao).toThrow();
    }
  });

  it('cobre toda combinação de status distintos — regra nova sem caso não passa', () => {
    const status = Object.values(VIDEO_STATUS);
    const cobertos = new Set(casos.map(caso => `${caso.de}>${caso.para}`));

    for (const de of status) {
      for (const para of status) {
        if (de !== para) {
          expect(cobertos.has(`${de}>${para}`), `${de} → ${para} sem caso`).toBe(true);
        }
      }
    }
  });
});
