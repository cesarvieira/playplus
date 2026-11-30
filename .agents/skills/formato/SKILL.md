---
name: formato-playplus
tipo: formato-projeto # tipo 2 — convenções DESTE projeto
projeto: playplus
aplica-se-a: [playplus]
referencia-skills: # skills de conhecimento (tipo 1) que este projeto adota
  - linguagens/javascript-typescript
  - arquitetura/ddd
  - arquitetura/arquitetura-orientada-eventos
  - backend-web/apis-rest
  - frontend/frameworks-js
  - seguranca/autenticacao-oauth
  - qualidade/codigo-limpo
  - qualidade/tdd
status: ativa
revisao: por-mudanca-de-decisao
---

# Formato do Projeto — Play+

> **Skill de Formato (tipo 2).** O manual que todo agente segue no Play+: _como se constrói aqui_.
> O universal vem das skills referenciadas; aqui ficam só as **decisões deste projeto**. O que não
> pode ser violado está em [`docs/CONTEXT.md`](../../../docs/CONTEXT.md) — esta skill não repete.

## Onde está cada convenção

| Assunto                           | Dono do fato                                                  |
| --------------------------------- | ------------------------------------------------------------- |
| Regras invioláveis, stack, escopo | `docs/CONTEXT.md`                                             |
| Decisões e justificativas         | `docs/adr/` (índice em `docs/adr/README.md`), `docs/stack.md` |
| Contrato HTTP e WebSocket         | `docs/api.md`                                                 |
| Layout de pastas                  | `docs/folder-structure.md`, `docs/architecture.md`            |
| Tema do admin                     | `apps/admin/docs/theme.md`                                    |
| Operação do worker / media gate   | `docs/worker-operations.md`, `docs/media-gate-operations.md`  |
| O que o gate prova                | `forja-hooks.toml`                                            |

## Stack fechada (não trocar sem ADR)

Fastify · drizzle + PostgreSQL · BullMQ + Valkey · FFmpeg · Nuxt 4 + Vue 3 + Pinia + Tailwind 4 ·
Garage(dev)/R2 (S3) · Sentry · vitest · eslint flat config + knip + prettier · pnpm + turbo.
Versões: leia os `package.json`.

## Convenções (o que o agente aplica sem perguntar)

### Arquitetura (`apps/api`)

- Módulo em `src/modules/<dominio>/` com quatro camadas:
  `domain/` (regra pura, sem framework nem I/O) · `application/` (use cases, commands, queries) ·
  `infra/` (banco, storage, FFmpeg) · `http/` (rotas, schemas, controllers).
- Infra compartilhada (DB, Valkey, storage, Sentry) em `src/infra/`; config e plugins em `src/config/`.
- Teste ao lado do código, em `tests/` da camada (`*.test.ts`).

### Dependências externas (ADR-008)

Classifique todo pacote novo:

- **Wrapper em `shared`** — lib pura, pequena, trocável (`slugify`, `gravatar-url`). Ponto único,
  API **estreitada**, nome **provider-neutro** (`getAvatarUrl`, não `getGravatarUrl`). Um módulo da
  API → `apps/api/src/shared/<capacidade>/` (import `#shared/*`); 2+ apps → `packages/shared`.
  Nomeie por capacidade (`text/`, `avatar/`), nunca `utils/`.
- **Repository/Adapter** — lib pesada com I/O (banco, storage, fila, cache, logger, crypto): atrás
  de um adapter em `infra/`; nada fora dele importa a lib, nem o tipo (reexporte alias, ex.
  `RedisClient`).
- **Deixar como está** — framework inseparável (Fastify, Zod, Nuxt/Vue/Pinia, Tailwind). No front,
  `hls.js` e `ofetch` ficam isolados por composable/api-client.

### API

- Base `/v1`; padrão `/modulo/recurso/:id` — ação extra só quando não cabe em verbo HTTP.
- 200/201: objeto direto, sem envelope. Listas: `{ "data": [...], "meta": { "total", "page", "limit" } }`.
- Erro: `{ "error": { "code": "VIDEO_NOT_FOUND", "message": "..." } }`, com o código vindo de
  `packages/shared` (`enums/error-code.ts`) — código novo nasce lá.
- Validação por JSON Schema nativo do Fastify.
- Auth: `Authorization: Bearer <access_token>`; WebSocket autentica por `?token=` (limitação do
  browser). Rotas 🔒 exigem `admin`.
- Progresso do player: WebSocket `player.progress` a cada ~10 s → upsert em `watch_progress`.
- Pipeline e eventos (`video.status`, `video.error`): `docs/api.md` e ADR-002.

### Worker (`packages/worker`)

- Jobs em `jobs/` (transcode, thumbnail, cleanup); processors em `processors/` (ffmpeg, upload).
- HLS: segmentos de 4 s; 240p · 480p · 720p · 1080p; `master.m3u8` + playlist por qualidade + `.ts`.
- Falha de FFmpeg e retry esgotado → Sentry.

### Shared (`packages/shared`)

Tipos, DTOs, enums, erros tipados e wrappers finos — **sem** use case nem lógica de negócio.
Mudança de contrato: verificar impacto em api, worker, web e admin; sinalizar breaking change.

### Frontend (`apps/web`, `apps/admin`)

- Composables para lógica reutilizável (`usePlayer`, `useProgress`, `useAuth`); Pinia para estado
  global (`auth`, `catalog`).
- **Admin — tema obrigatório** (`app/assets/css/theme/`, guia em `apps/admin/docs/theme.md`):
  - cores só por token `peach-*` e `status-*` — nunca hex, `gray-*`, `white`, `red-*` nos `.vue`;
  - tipografia `text-pl-*` (evite `text-sm`, `text-xs`, `text-2xl`);
  - tamanhos `size-pl-icon*`, `size-pl-media-*` (evite `size-4`, `size-12`);
  - padrão visual em 2+ lugares → classe `pl-*` em `theme/components.css`;
  - overlay/toast → `pl-toast-host`, `z-pl-toast` (evite `z-[60]`, `top-20`);
  - token novo → `theme/tokens.css` (`@theme`); carregamento só via `main.css`.

### Testes

Herda `qualidade/tdd`. Toda regra de `domain/` e todo use case têm teste; rotas via `app.inject`.
Hoje banco, Valkey e storage são dublês — não declare "provado contra o banco" sem teste que suba um.

## Severidade na revisão

- 🔴 **bloqueia** — só quando cita uma regra inviolável de `docs/CONTEXT.md` ou um ADR. Sem fonte,
  vira 🔵.
- 🟡 **corrigir antes do merge** — viola uma convenção desta skill.
- 🔵 **sugestão** — gosto, legibilidade, achado sem fonte.

## DoR — pronto para começar

- História com EF (ou seção de roadmap fechada) e forks respondidos; tela aponta o tema/padrão.

## DoD — pronto para liberar

- [ ] Convenções acima + checklist da skill da linguagem
- [ ] `git push` verde no motor da forja (`.prova-pre-push.json` do commit)
- [ ] `/revisar` sem 🔴
- [ ] Contrato em `packages/shared` e `docs/api.md` atualizados se o endpoint mudou

## Fluxo de trabalho

- **Branch:** `historia/<n>-slug`, `bugfix/<n>-slug`, `chore/<slug>` — kebab-case ASCII.
- **Commit:** Conventional Commits em pt-BR — `<tipo>: <descrição minúscula>`, tipo da comunidade
  (`feat`, `fix`, `docs`, `chore`, `refactor`, `test`), descrição começando por verbo no presente
  (adiciona, corrige, remove). Com issue: `(#N)` no fim.
- **Merge:** da história com `--no-ff` (linhagem da forja).
- **Ambientes:** dev `docker-compose.yml` (Garage, ADR-010); prod R2 + Cloudflare, trocado só por `STORAGE_*`.
- **Esteira:** `/forja <n>` → PR → `/revisar <#PR>` → merge humano.
- Projeto pessoal: não sugira multi-tenancy, billing ou escala enterprise sem pedido explícito.
