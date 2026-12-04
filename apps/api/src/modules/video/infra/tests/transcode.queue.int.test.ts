import { randomUUID } from 'node:crypto';

import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildTranscodeJobId, VIDEO_QUEUE_NAME } from '@playplus/shared';

import { TranscodeQueue } from '../transcode.queue.ts';

// Valkey + BullMQ reais (testcontainers). O que o dublê de transcode.queue.test.ts não prova:
// que o BullMQ de verdade aceita o jobId do shared e o usa para deduplicar — a base da
// idempotência de transcodificação do ADR-005.
describe('TranscodeQueue — Valkey real', () => {
  let conexao: Redis;
  let fila: TranscodeQueue;

  beforeAll(() => {
    conexao = new Redis(process.env.VALKEY_URL ?? '', { maxRetriesPerRequest: null });
    fila = new TranscodeQueue(conexao);
  });

  afterAll(async () => {
    await fila.close();
    await conexao.quit();
  });

  it('enfileirar o mesmo vídeo duas vezes deixa um job só, e ele fica ativo', async () => {
    const videoId = randomUUID();
    const payload = {
      videoId,
      storageOriginalKey: `videos/${videoId}/original/f.mp4`,
      fileName: 'f.mp4',
      fileSize: 1,
    };

    await fila.enqueue(payload);
    await fila.enqueue(payload);

    const leitura = new Queue(VIDEO_QUEUE_NAME, { connection: conexao });
    const jobs = await leitura.getJobs(['waiting', 'active', 'delayed']);
    await leitura.close();

    expect(jobs.filter(job => job.id === buildTranscodeJobId(videoId))).toHaveLength(1);
    expect(await fila.isJobActive(videoId)).toBe(true);
    expect(await fila.getJobState(videoId)).toBe('waiting');
  });

  it('vídeo nunca enfileirado não tem job', async () => {
    const videoId = randomUUID();

    expect(await fila.isJobActive(videoId)).toBe(false);
    expect(await fila.getJobState(videoId)).toBeNull();
  });
});
