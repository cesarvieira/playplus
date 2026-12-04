# Worker — operação e resiliência

Guia curto para rodar o worker de transcodificação (`packages/worker`) em desenvolvimento e produção.

## Desenvolvimento

O worker sobe com o monorepo via Turbo:

```bash
pnpm dev
# ou isolado:
pnpm --filter @playplus/worker dev
```

- Processo no **host** (FFmpeg no PATH ou `FFMPEG_PATH` no `.env`)
- Reinício manual ao alterar código (`--watch` no script `dev`)
- Sem Sentry se `SENTRY_DSN` estiver ausente

## Produção

O worker é o serviço `worker` do [`docker-compose.prod.yml`](../docker-compose.prod.yml), na imagem
`ghcr.io/cesarvieira/playplus-worker` (Node + FFmpeg do Alpine), publicado pelo deploy por tag
([ADR-011](adr/ADR-011-deploy-portainer-e-release-calver.md)). `restart: unless-stopped`; sobe só
depois do `migrate`.

### Healthcheck / readiness

No boot o worker valida PostgreSQL, Valkey, o storage (Garage em dev, R2 em prod) e FFmpeg (`ping*` em `src/index.ts`). Se qualquer dependência falhar, o processo encerra com código 1 — o Docker o reinicia (`restart: unless-stopped`).

### Sentry

Defina `SENTRY_DSN` (em produção, `SENTRY_DSN_WORKER` na stack) para capturar:

- Jobs que esgotam todas as tentativas BullMQ
- Jobs stalled (warning)

Falhas intermediárias (retries automáticos) **não** são enviadas ao Sentry.

### Graceful shutdown

`SIGTERM` / `SIGINT` disparam `worker.close()` (BullMQ aguarda o job ativo). Timeout de shutdown: **25 minutos** (abaixo do `lockDuration` de 30 min). Em produção o Docker espera só `stop_grace_period: 60s` antes do SIGKILL: um deploy no meio de uma transcodificação longa mata o FFmpeg, o job fica stalled até o lock expirar e o vídeo é reprocessado (BullMQ ou a reconciliação). Publicar sem vídeo em processamento evita refazer o trabalho. Se o worker morrer no meio de um job, a API reconcilia vídeos `processing` stale via `VIDEO_STALE_MINUTES`.

## BullMQ — stalled jobs

Configuração explícita no worker:

| Opção             | Valor  |
| ----------------- | ------ |
| `lockDuration`    | 30 min |
| `stalledInterval` | 1 min  |
| `maxStalledCount` | 2      |

Jobs stalled voltam à fila; após esgotar stalls, caem em `failed` e o watchdog da API pode marcar o vídeo como `error`.
