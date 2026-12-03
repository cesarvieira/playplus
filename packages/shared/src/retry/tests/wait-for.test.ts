import { describe, expect, it, vi } from 'vitest';

import { waitFor } from '../wait-for.ts';

const semEspera = () => Promise.resolve();

describe('waitFor', () => {
  it('segue na hora quando a dependência já responde', async () => {
    const check = vi.fn().mockResolvedValue('ok');

    await waitFor('postgres', check, { sleep: semEspera });

    expect(check).toHaveBeenCalledTimes(1);
  });

  it('tenta de novo com backoff exponencial limitado até responder', async () => {
    const check = vi
      .fn()
      .mockRejectedValueOnce(new Error('ECONNREFUSED'))
      .mockRejectedValueOnce(new Error('ECONNREFUSED'))
      .mockRejectedValueOnce(new Error('ECONNREFUSED'))
      .mockResolvedValue('ok');
    const esperas: number[] = [];

    await waitFor('postgres', check, {
      initialDelayMs: 100,
      maxDelayMs: 300,
      sleep: semEspera,
      onRetry: ({ delayMs }) => esperas.push(delayMs),
    });

    expect(check).toHaveBeenCalledTimes(4);
    expect(esperas).toEqual([100, 200, 300]);
  });

  it('relança o último erro quando esgota as tentativas', async () => {
    const check = vi.fn().mockRejectedValue(new Error('ENOTFOUND postgres'));

    await expect(waitFor('postgres', check, { attempts: 3, sleep: semEspera })).rejects.toThrow(
      'ENOTFOUND postgres',
    );
    expect(check).toHaveBeenCalledTimes(3);
  });
});
