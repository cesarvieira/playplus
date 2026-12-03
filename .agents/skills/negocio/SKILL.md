---
name: negocio-playplus
tipo: negocio # tipo 3 — conhecimento de NEGÓCIO/domínio
projeto: playplus
dominio: streaming pessoal de vídeo sob demanda (VOD)
aplica-se-a: [playplus]
status: ativa
revisao: por-mudanca-de-regra
---

# Negócio — Play+ (vídeo, sessão de mídia, progresso)

> **Skill de Negócio (tipo 3).** As regras do domínio que a EF cita e o código cumpre. Cada RN tem
> número (cite-o na EF, no teste e no comentário do código que a implementa) e **fonte**. Regra sem
> fonte não entra aqui: vira fork na EF. Onde a decisão ainda não existe, está marcado
> ⟨aberto⟩ com a issue que a decide — **não implemente por suposição**.

## O que é o negócio

Um acervo pessoal de filmes e séries: o administrador sobe o arquivo, o sistema o transforma em
HLS adaptativo, e o espectador assiste e retoma de onde parou. Sem venda, sem anúncio, sem público
externo — o valor é guardar e assistir com conforto e privacidade.

## Atores

| Ator           | Quem é                                 | O que faz                                              |
| -------------- | -------------------------------------- | ------------------------------------------------------ |
| Espectador     | usuário com papel `viewer`             | navega no catálogo publicado, assiste, retoma          |
| Administrador  | usuário com papel `admin`              | tudo do espectador + sobe, edita, publica e reprocessa |
| Worker         | processo de transcodificação           | consome a fila, gera o HLS, publica eventos de status  |
| Borda de mídia | Worker Cloudflare (prod) / Caddy (dev) | valida o token antes de servir qualquer byte           |

## Glossário

| Termo                   | Definição                                                                    | No código                      |
| ----------------------- | ---------------------------------------------------------------------------- | ------------------------------ |
| Vídeo                   | um título do acervo (filme ou, no futuro, episódio)                          | `VideoEntity`, tabela `videos` |
| Original                | o arquivo enviado pelo admin, intocado                                       | `storageOriginalKey`           |
| Rendição                | uma qualidade do HLS (240p, 480p, 720p, 1080p)                               | `renditions.ts`                |
| Status de processamento | onde o vídeo está no pipeline: `pending → queued → processing → ready/error` | `VIDEO_STATUS`                 |
| Publicação              | quando o vídeo aparece no catálogo — independente do status                  | `published_at`                 |
| Rascunho / agendado     | `published_at` nulo / no futuro                                              | —                              |
| Token de mídia          | credencial curta, por vídeo, que abre o prefixo `videos/{id}` na borda       | `MEDIA_TOKEN_SECRET`, `?t=`    |
| Progresso               | a última posição assistida de um vídeo                                       | `watch_progress` (planejado)   |

## Regras — vídeo

| #      | Regra                                                                                                                                                                                                              | Fonte                                                            |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| RN-V01 | O status só anda pelas transições `pending→queued`, `queued→processing`, `processing→ready`, `processing→error`, `error→queued`. `ready` é final. Qualquer outra é recusada (`InvalidVideoStatusTransitionError`). | `VALID_TRANSITIONS` · ADR-005 · [casos](casos/video-status.json) |
| RN-V02 | Transcodificar exige o original no storage (`upload_complete = true`).                                                                                                                                             | ADR-005                                                          |
| RN-V03 | Um vídeo tem no máximo um job de transcodificação ativo; reenfileirar responde `409 JOB_ALREADY_QUEUED`.                                                                                                           | ADR-005 · CONTEXT regra 3                                        |
| RN-V04 | Só `status: ready` é reproduzível; antes disso, os metadados aparecem sem `stream_url` e o play responde `409 VIDEO_NOT_READY`.                                                                                    | CONTEXT regra 4 · `docs/api.md`                                  |
| RN-V05 | Retry esgotado leva a `status: error` com o motivo, evento `video.error` e alerta no Sentry. O admin pode reenfileirar (`error → queued`).                                                                         | CONTEXT regra 4                                                  |
| RN-V06 | Vídeo parado em `queued`/`processing` além de `VIDEO_STALE_MINUTES` (padrão 120) é reconciliado pela API.                                                                                                          | `reconcile-stale-videos.use-case.ts`                             |
| RN-V07 | Publicação é independente do status: o catálogo mostra só `published_at <= agora`; rascunho e agendado ficam ocultos (404 para o espectador).                                                                      | `docs/api.md` § publicação                                       |
| RN-V08 | Agendar exige data estritamente futura.                                                                                                                                                                            | `docs/api.md` § schedule                                         |
| RN-V09 | Publicar um vídeo que não está `ready` ⟨aberto⟩ — hoje não há regra escrita que impeça.                                                                                                                            | —                                                                |

## Regras — sessão de mídia (entrega)

| #      | Regra                                                                                                                                          | Fonte                     |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| RN-M01 | Nenhum objeto de mídia é servido sem token válido; o bucket é privado e o único leitor é a borda.                                              | ADR-007 · CONTEXT regra 1 |
| RN-M02 | O token cobre o prefixo `videos/{id}` inteiro (manifesto, playlists, segmentos, thumbnail) e vale `MEDIA_TOKEN_TTL_SECONDS` (padrão 600 s).    | ADR-007 camada 1          |
| RN-M03 | O token viaja como `?t=` em toda requisição de mídia, e o player o reanexa a cada playlist e segmento.                                         | ADR-007 camada 1          |
| RN-M04 | O player (hls.js) renova o token antes de expirar (60 s de folga, nova tentativa em 15 s). HLS nativo do iOS não renova — limitação conhecida. | ADR-007                   |
| RN-M05 | Hoje o token é anônimo-por-vídeo; atrelar a usuário é evolução prevista, sem trocar o gate.                                                    | ADR-007 § escopo          |

## Regras — progresso

| #      | Regra                                                                            | Fonte                             |
| ------ | -------------------------------------------------------------------------------- | --------------------------------- |
| RN-P01 | O player informa a posição a cada ~10 s; o servidor guarda só a última (upsert). | `docs/api.md` § `player.progress` |
| RN-P02 | Ao abrir o vídeo, o player retoma da última posição salva.                       | CONTEXT § produto                 |
| RN-P03 | Transporte (WebSocket × REST) e dono do progresso (usuário × perfil) ⟨aberto⟩.   | issue #141 (bloqueada)            |
| RN-P04 | Quando um vídeo conta como "assistido" (`completed`) ⟨aberto⟩.                   | issue #141                        |

> Sem casos JSON de progresso enquanto RN-P03/P04 estiverem abertas: caso executável de regra que
> não existe vira regra inventada. Os casos entram junto com a EF da #141.

## Casos executáveis

`casos/*.json` — entrada, saída esperada e a RN de origem. O teste lê o arquivo; mudar a regra é
mudar o caso **e** a fonte, nunca só o código.

| Arquivo                                      | Regras | Provado por                                                          |
| -------------------------------------------- | ------ | -------------------------------------------------------------------- |
| [video-status.json](casos/video-status.json) | RN-V01 | `apps/api/src/modules/video/domain/tests/video-status.casos.test.ts` |

## Edge cases do domínio

- Upload interrompido: `pending` com `upload_complete = false`; a URL presigned é renovável.
- Job que falhou ou travou fica órfão na fila: é removido ao reenfileirar e na reconciliação
  (`removeOrphanJob`), senão a guarda de RN-V03 bloquearia o vídeo para sempre.
- Token expira no meio de um filme longo: RN-M04; no iOS nativo, a reprodução para no `exp`.
- Vídeo agendado chega na hora: aparece no catálogo sem nenhum job (é só o filtro de RN-V07).

## Fontes

ADR-004, ADR-005, ADR-007 · `docs/api.md` · `docs/CONTEXT.md` · `packages/shared/src/domain/video-status.transitions.ts`.
