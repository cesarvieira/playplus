import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';

import { videoTags } from '#infra/database/schema';
import { createTestDatabase, type TestDatabase } from '../../../../test/pglite.ts';
import { TaxonomyRepository } from '../taxonomy.repository.ts';
import { VideoRepository } from '../video.repository.ts';

// Postgres real (PGlite + migrations de produção). Só o que um dublê não prova: ON CONFLICT,
// chave estrangeira e cascata. A lógica de cada método continua coberta pelos testes com dublê
// em video.repository.test.ts e taxonomy.repository.test.ts.
describe('VideoRepository + TaxonomyRepository — Postgres real', () => {
  let banco: TestDatabase;
  let videosRepo: VideoRepository;
  let taxonomia: TaxonomyRepository;

  beforeEach(async () => {
    banco = await createTestDatabase();
    videosRepo = new VideoRepository(banco.db);
    taxonomia = new TaxonomyRepository(banco.db);
  });

  afterEach(async () => {
    await banco.close();
  });

  it('as migrations aplicam num banco vazio e o vídeo nasce pendente', async () => {
    const video = await videosRepo.create({ title: 'Meu filme', fileName: 'filme.mp4', fileSize: 1024 });

    const lido = await videosRepo.findById(video.id);
    expect(lido?.title).toBe('Meu filme');
    expect(lido?.status).toBe('pending');
  });

  it('findOrCreateByNames de tags é idempotente: ON CONFLICT no slug não duplica', async () => {
    const primeira = await taxonomia.findOrCreateByNames('tag', ['Ação', 'Comédia']);
    const segunda = await taxonomia.findOrCreateByNames('tag', ['ação', 'Comédia', 'Drama']);

    expect(primeira).toHaveLength(2);
    expect(segunda).toHaveLength(3);
    expect(segunda).toEqual(expect.arrayContaining(primeira));
  });

  it('updateMetadata grava as relações e apagar o vídeo derruba os vínculos em cascata', async () => {
    const video = await videosRepo.create({ title: 'Filme', fileName: 'f.mp4', fileSize: 1 });
    const tagIds = await taxonomia.findOrCreateByNames('tag', ['Suspense', 'Noir']);

    const atualizado = await videosRepo.updateMetadata(video.id, {
      scalars: { description: 'sinopse' },
      relations: { tagIds },
    });
    expect(atualizado?.description).toBe('sinopse');
    expect(atualizado?.tags.map(tag => tag.name).sort()).toEqual(['Noir', 'Suspense']);

    expect(await videosRepo.delete(video.id)).toBe(true);

    const vinculos = await banco.db.select().from(videoTags).where(eq(videoTags.videoId, video.id));
    expect(vinculos).toHaveLength(0);
    // a tag em si sobrevive: a cascata é só do lado do vídeo
    expect(await taxonomia.findOrCreateByNames('tag', ['Noir'])).toEqual(
      expect.arrayContaining([expect.any(String)]),
    );
  });

  it('vínculo com tag inexistente é recusado pela chave estrangeira', async () => {
    const video = await videosRepo.create({ title: 'Filme', fileName: 'f.mp4', fileSize: 1 });

    await expect(
      videosRepo.updateMetadata(video.id, {
        scalars: {},
        relations: { tagIds: ['00000000-0000-4000-8000-00000000dead'] },
      }),
    ).rejects.toThrow();
  });
});
