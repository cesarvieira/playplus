import { randomUUID } from 'node:crypto';

import { Queue, QueueEvents } from 'bullmq';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  buildTranscodeJobId,
  VIDEO_QUEUE_NAME,
  VIDEO_TRANSCODE_JOB_NAME,
  type TranscodeJobPayload,
} from '@playplus/shared';

const processados: TranscodeJobPayload[] = [];

// O FFmpeg e o storage não entram aqui: o que se prova é a FILA — que um job publicado com os
// nomes do shared (como a api publica) chega ao processador do worker, com o payload inteiro.
vi.mock('../../../jobs/transcode.job.ts', () => ({
  processTranscodeJob: vi.fn(async (job: { data: TranscodeJobPayload }) => {
    processados.push(job.data);
  }),
}));

const { createTranscodeWorker, closeTranscodeWorker } = await import('../transcode.worker.ts');

describe('createTranscodeWorker — Valkey real', () => {
  let conexao: Redis;
  let fila: Queue;
  let eventos: QueueEvents;
  let worker: ReturnType<typeof createTranscodeWorker>;

  beforeAll(async () => {
    conexao = new Redis(process.env.VALKEY_URL ?? '', { maxRetriesPerRequest: null });
    fila = new Queue(VIDEO_QUEUE_NAME, { connection: conexao });
    eventos = new QueueEvents(VIDEO_QUEUE_NAME, { connection: { url: process.env.VALKEY_URL } });
    await eventos.waitUntilReady();
    worker = createTranscodeWorker(conexao);
  });

  afterAll(async () => {
    await closeTranscodeWorker(worker);
    await eventos.close();
    await fila.close();
    await conexao.quit();
  });

  it('consome o job publicado com o nome de fila e de job do contrato', async () => {
    const videoId = randomUUID();
    const payload: TranscodeJobPayload = {
      videoId,
      storageOriginalKey: `videos/${videoId}/original/f.mp4`,
      fileName: 'f.mp4',
      fileSize: 1,
    };

    const job = await fila.add(VIDEO_TRANSCODE_JOB_NAME, payload, {
      jobId: buildTranscodeJobId(videoId),
    });
    await job.waitUntilFinished(eventos, 30_000);

    expect(processados).toContainEqual(payload);
  });
});
