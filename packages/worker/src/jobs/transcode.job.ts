import { UnrecoverableError, type Job } from 'bullmq';
import { z } from 'zod';

import {
  VIDEO_STATUS,
  assertValidStatusTransition,
  buildTranscodeJobId,
  type TranscodeJobPayload,
} from '@playplus/shared';
import { logger } from '../config/logger.ts';
import type { VideoRepository } from '../infra/database/video.repository.ts';
import { videoRepository } from '../infra/database/video.repository.ts';
import { createProgressThrottle } from '../infra/events/progress-throttle.ts';
import {
  createVideoEventPublisher,
  type VideoEventPublisher,
} from '../infra/events/video-events.ts';
import { FfmpegProcessError } from '../processors/ffmpeg/errors.ts';
import { TRANSCODE_PROGRESS } from '../processors/progress.ts';
import type { TranscodeProcessor, TranscodeResult } from '../processors/transcode.processor.ts';
import { createFfmpegTranscodeProcessor } from '../processors/transcode.processor.ts';

const transcodeJobPayloadSchema = z.object({
  videoId: z.uuid(),
  storageOriginalKey: z.string().min(1),
  fileName: z.string().min(1),
  fileSize: z.number().int().positive(),
});

interface ProcessTranscodeJobDeps {
  processor: TranscodeProcessor;
  videoRepo: VideoRepository;
  eventPublisher?: VideoEventPublisher;
}

const noopEventPublisher: VideoEventPublisher = {
  async publishVideoStatus() {
    void Promise.resolve();
  },
  async publishVideoError() {
    void Promise.resolve();
  },
  async publishVideoRetry() {
    void Promise.resolve();
  },
};

// Montadas no primeiro job, não ao importar o módulo: criar o publicador abre a conexão com o
// Valkey, e um import não pode ter efeito de rede (os testes de unidade importam este arquivo).
let defaultDeps: ProcessTranscodeJobDeps | undefined;

function getDefaultDeps(): ProcessTranscodeJobDeps {
  defaultDeps ??= {
    processor: createFfmpegTranscodeProcessor(),
    videoRepo: videoRepository,
    eventPublisher: createVideoEventPublisher(),
  };
  return defaultDeps;
}

function getMaxAttempts(job: Job<TranscodeJobPayload>): number {
  return job.opts.attempts ?? 1;
}

function isLastAttempt(job: Job<TranscodeJobPayload>): boolean {
  return job.attemptsMade + 1 >= getMaxAttempts(job);
}

function resolveJobId(job: Job<TranscodeJobPayload>): string {
  return job.id ?? buildTranscodeJobId(job.data.videoId);
}

function resolveVideoErrorReason(error: unknown): string {
  if (error instanceof FfmpegProcessError) {
    return error.reason;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'transcode_failed';
}

export async function processTranscodeJob(
  job: Job<TranscodeJobPayload>,
  deps: ProcessTranscodeJobDeps = getDefaultDeps(),
): Promise<void> {
  const parsed = transcodeJobPayloadSchema.safeParse(job.data);

  if (!parsed.success) {
    logger.error(
      { jobId: job.id, issues: parsed.error.issues },
      'Payload de transcode inválido',
    );
    throw new UnrecoverableError('Payload de transcode inválido');
  }

  const payload: TranscodeJobPayload = parsed.data;
  const jobId = resolveJobId(job);
  const eventPublisher = deps.eventPublisher ?? noopEventPublisher;
  const shouldPublishProgress = deps.eventPublisher !== undefined;

  logger.info(
    {
      jobId,
      videoId: payload.videoId,
      attempt: job.attemptsMade + 1,
      maxAttempts: getMaxAttempts(job),
    },
    'Transcode job recebido',
  );

  if (job.attemptsMade === 0) {
    await deps.videoRepo.updateStatus(payload.videoId, VIDEO_STATUS.PROCESSING);
  }

  const progressThrottle = createProgressThrottle((progress) => {
    if (!shouldPublishProgress) {
      return;
    }

    void eventPublisher.publishVideoStatus({
      video_id: payload.videoId,
      job_id: jobId,
      status: VIDEO_STATUS.PROCESSING,
      progress,
    });
  });

  if (shouldPublishProgress) {
    await eventPublisher.publishVideoStatus({
      video_id: payload.videoId,
      job_id: jobId,
      status: VIDEO_STATUS.PROCESSING,
      progress: 0,
    });
  }

  try {
    const transcodeContext = shouldPublishProgress
      ? {
          jobId,
          onProgress: (progress: number) => {
            progressThrottle.report(progress);
          },
        }
      : { jobId };

    const result: TranscodeResult = await deps.processor.transcode(payload, transcodeContext);

    if (shouldPublishProgress) {
      progressThrottle.flush(TRANSCODE_PROGRESS.FINALIZE);
    }

    assertValidStatusTransition(VIDEO_STATUS.PROCESSING, VIDEO_STATUS.READY);

    await deps.videoRepo.updateStatus(payload.videoId, VIDEO_STATUS.READY, {
      duration: result.durationSeconds,
      storageHlsPrefix: result.storageHlsPrefix,
      ...(result.thumbnailKey !== undefined ? { thumbnailKey: result.thumbnailKey } : {}),
    });

    if (shouldPublishProgress) {
      await eventPublisher.publishVideoStatus({
        video_id: payload.videoId,
        job_id: jobId,
        status: VIDEO_STATUS.READY,
        progress: 100,
      });
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Falha na transcodificação';

    if (isLastAttempt(job)) {
      const reason = resolveVideoErrorReason(error);

      await deps.videoRepo.updateStatus(payload.videoId, VIDEO_STATUS.ERROR, {
        errorReason: message,
      });

      if (shouldPublishProgress) {
        await eventPublisher.publishVideoError({
          video_id: payload.videoId,
          job_id: jobId,
          reason,
        });

        await eventPublisher.publishVideoStatus({
          video_id: payload.videoId,
          job_id: jobId,
          status: VIDEO_STATUS.ERROR,
          reason,
        });
      }

      logger.error(
        { jobId, videoId: payload.videoId, err: error },
        'Transcode esgotou tentativas',
      );
    } else if (shouldPublishProgress) {
      await eventPublisher.publishVideoRetry({
        video_id: payload.videoId,
        job_id: jobId,
        attempt: job.attemptsMade + 1,
        max_attempts: getMaxAttempts(job),
        reason: resolveVideoErrorReason(error),
      });
    }

    throw error;
  }
}
