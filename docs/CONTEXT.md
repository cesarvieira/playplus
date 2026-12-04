# CONTEXT — a verdade deste produto

> O que a IA lê para saber **onde está** e **o que não pode violar** no Play+. O universal vem da
> forja (`forja/AGENTS.md`); aqui só entra o que **não se deriva do código**. Estrutura de pastas,
> nome de classe e versão de biblioteca se leem no repositório — não duplique.
>
> `⟨confirmar⟩` marca o que ainda não foi decidido por escrito. Não chute: pergunte.

---

## O produto

**Nome:** Play+
**Cliente:** uso pessoal do mantenedor — não há cliente externo.
**O que faz, em uma frase:** guarda, transcodifica e reproduz filmes e séries, retomando do ponto em
que parou.
**Quem usa:**

| Perfil   | O que faz                                                                  |
| -------- | -------------------------------------------------------------------------- |
| `viewer` | navega no catálogo (`apps/web`), assiste, retoma do `watch_progress`       |
| `admin`  | tudo do viewer **mais** upload, metadados, transcodificação (`apps/admin`) |

Não é multi-tenant nem serviço público em escala.

---

## A stack real

> Os _comandos_ de build, teste e prova vivem em `forja-hooks.toml`; o _onde_ em `forja-perfil.sh`.
> Justificativas de cada escolha: [`docs/stack.md`](stack.md).

| Camada         | Tecnologia                                                                | Observação                                                                                      |
| -------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Backend        | Fastify (TS) — `apps/api`                                                 | DDD por módulo: `domain/ application/ infra/ http/`                                             |
| Frontend       | Nuxt 4 + Vue 3 + Tailwind 4 — `apps/web` (:3001) e `apps/admin` (:3002)   | dois fronts; o perfil só declara `apps/web` em `FRONT_DIR`                                      |
| Banco          | PostgreSQL (Docker no VPS) + drizzle                                      | migrations em `apps/api/drizzle/`                                                               |
| Fila / eventos | BullMQ + Valkey; worker→API por pub/sub Valkey                            | worker é processo independente (`packages/worker`, FFmpeg)                                      |
| Infra          | Portainer EE (Docker de um nó) + Traefik; Cloudflare R2 + Worker de mídia | dev: Garage (ADR-010) + Caddy; prod: `docker-compose.prod.yml`, deploy por tag CalVer (ADR-011) |
| Contratos      | `packages/shared`                                                         | tipos, DTOs, enums, erros e wrappers finos (ADR-008) — sem lógica                               |

**Integrações externas:**

| Integração                         | O que faz                                                            | Onde está o adaptador                            |
| ---------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------ |
| Garage / R2 (S3 API)               | storage de originais e segmentos HLS                                 | `apps/api/src/infra/storage/`, `packages/worker` |
| Cloudflare (CDN + Worker de mídia) | entrega HLS e gate de token                                          | `infra/media-gate` (ADR-007)                     |
| Sentry                             | erros em api e worker (nuxt: previsto, ainda não ligado ⟨confirmar⟩) | `@sentry/node` em `apps/api` e `packages/worker` |
| Gravatar                           | avatar de usuário                                                    | `packages/shared` `avatar/` (`getAvatarUrl`)     |

---

## O design deste produto

**Onde está:** não há mockup. O tema do admin é a fonte visual:
[`apps/admin/docs/theme.md`](../apps/admin/docs/theme.md) e `apps/admin/app/assets/css/theme/`.

**O que no design NÃO se copia:** — (sem protótipo).

---

## As regras invioláveis deste projeto

1. **Nenhum objeto de mídia é público.** Origin privado + token assinado na borda (ADR-007).
   _Por quê:_ bucket alcançável é vídeo pessoal vazado para scanner.
2. **A API nunca recebe o binário do vídeo.** Upload é direto ao storage por presigned URL.
   _Por quê:_ VPS pequeno; um upload de GB derrubaria a API.
3. **Transcodificação é assíncrona e idempotente.** Rota HTTP só enfileira; `upload_complete` e
   a guarda de job duplicado (`JOB_ALREADY_QUEUED`) seguem ADR-005. _Por quê:_ FFmpeg leva
   minutos; reenfileirar gera segmentos concorrentes no mesmo prefixo.
4. **Vídeo só toca com `status: ready`** — antes disso `409 VIDEO_NOT_READY`. Retry esgotado →
   `status: error` + evento `video.error` + Sentry. _Por quê:_ playlist parcial quebra o player.
5. **API ↔ worker só pela fila / pub/sub Valkey** (ADR-002). Nenhum app importa outro app; tipos
   cruzados vêm só de `packages/shared`. _Por quê:_ o worker precisa reiniciar/escalar sozinho.
6. **Lógica de negócio só em `domain/` e `application/`** — nunca em `http/` ou `infra/`; nenhum
   módulo acessa o domínio de outro.
7. **Credenciais do storage nunca chegam ao cliente.** `access_token` só em memória (15 min);
   `refresh_token` em cookie `httpOnly; Secure; SameSite=Strict` com rotation (ADR-006).
8. **Garage ↔ R2 só por variável de ambiente** (`STORAGE_*`) — nenhuma linha de código muda.
9. **`admin` inclui `viewer`** (ADR-004) — role única, hierarquia implícita.

---

## Os domínios de negócio que este produto toca

| Domínio                       | Skill agnóstica (fábrica) | Overlay específico (aqui) |
| ----------------------------- | ------------------------- | ------------------------- |
| Streaming de vídeo (HLS, VOD) | — ⟨confirmar⟩             | `.agents/skills/negocio/` |

Sem fiscal, trabalhista, financeiro ou legal: a Regra #0 não tem gatilho hoje.

---

## O que já decidimos (e não vamos rediscutir)

| Decisão                                    | Por quê (resumo)                         | ADR                                                                 |
| ------------------------------------------ | ---------------------------------------- | ------------------------------------------------------------------- |
| Monorepo pnpm + turbo                      | contratos compartilhados num só lugar    | [ADR-001](adr/ADR-001-monorepo-bootstrap-v0.md)                     |
| Eventos worker→API por Valkey pub/sub      | sem acoplar processos                    | [ADR-002](adr/ADR-002-worker-events-valkey-pubsub.md)               |
| HLS em dev via nginx                       | paridade com a CDN                       | [ADR-003](adr/ADR-003-hls-delivery-dev-nginx-proxy.md)              |
| Admin inclui viewer                        | role única                               | [ADR-004](adr/ADR-004-admin-role-includes-viewer.md)                |
| `upload_complete` + idempotência de job    | sem transcode duplicado                  | [ADR-005](adr/ADR-005-video-upload-complete-and-job-idempotency.md) |
| Auth SSR + M2M com rotation                | token fora do localStorage               | [ADR-006](adr/ADR-006-auth-ssr-m2m-token-rotation.md)               |
| Origin privado + token assinado            | mídia nunca pública                      | [ADR-007](adr/ADR-007-media-private-origin-signed-token.md)         |
| Desacoplamento de pacotes externos         | troca de lib = um arquivo                | [ADR-008](adr/ADR-008-desacoplamento-pacotes-externos.md)           |
| Forja 5.2 no layout padrão (sai o preator) | fábrica comum aos projetos do mantenedor | [ADR-009](adr/ADR-009-adocao-da-forja.md)                           |

Baseline técnica: [`docs/stack.md`](stack.md).

---

## O que está fora de escopo

- Multi-tenancy, billing, planos ou escalabilidade enterprise — só sob pedido explícito.
- Upload pela API (ver regra 2).
- Live streaming; só VOD.

---

## Estado atual

**Onde estamos:** aponte para o board — GitHub Issues com label `historia`.
**O que está em construção:** backlog convertido em 16 histórias, ainda em rascunho em
`docs/especificacoes/_rascunho-preator/` (vieram do preator; viram issues ou EFs).
**O que está quebrado e conhecido:**

- quase todos os testes usam dublês de banco, Valkey e storage, de propósito. O que só um serviço
  real prova tem suíte própria e mínima: `pnpm test:db` (Postgres via PGlite, no pre-push) e
  `pnpm test:int` (Valkey via testcontainers, no modo completo). Storage (Garage/R2) e FFmpeg
  ainda não têm teste real.
