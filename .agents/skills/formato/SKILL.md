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
> pode ser violado está em [`docs/CONTEXT.md`](../../../docs/CONTEXT.md); a regra de negócio, em
> [`../negocio/SKILL.md`](../negocio/SKILL.md). Nome de arquivo, pasta, composable ou store **não**
> mora aqui: leia o código — fato copiado envelhece e passa a mentir.

## Onde está cada convenção

| Assunto                                    | Dono do fato                                                                              |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Regras invioláveis, stack, escopo          | `docs/CONTEXT.md`                                                                         |
| Regra de negócio (vídeo, mídia, progresso) | `.agents/skills/negocio/SKILL.md` (+ `casos/*.json`)                                      |
| Decisões e justificativas                  | `docs/adr/` (índice e modelo em `docs/adr/README.md`), `docs/stack.md`                    |
| O que cada história constrói               | `docs/especificacoes/` (EF por história, as-built, matriz)                                |
| Contrato HTTP e WebSocket                  | `docs/api.md` · tipos e `ERROR_CODES` em `packages/shared`                                |
| Tema do admin                              | `apps/admin/docs/theme.md`                                                                |
| Operação (worker, media gate, playbooks)   | `docs/worker-operations.md`, `docs/media-gate-operations.md`, `docs/processos/playbooks/` |
| O que o gate prova                         | `forja-hooks.toml`                                                                        |

## Stack fechada (não trocar sem ADR)

Fastify · drizzle + PostgreSQL · BullMQ + Valkey · FFmpeg · Nuxt 4 + Vue 3 + Pinia + Tailwind 4 ·
Garage(dev)/R2 (S3) · Sentry · vitest · eslint flat config + knip + prettier · pnpm + turbo.
Versões: leia os `package.json`.

## Convenções (o que o agente aplica sem perguntar)

### Arquitetura (`apps/api`)

- Módulo em `src/modules/<dominio>/` com quatro camadas: `domain/` (regra pura, sem framework nem
  I/O) · `application/` (use cases) · `infra/` (banco, storage, fila) · `http/` (rotas e schemas).
- Repositório recebe `Database` (`#infra/database/database`), nunca o tipo do driver.
- Teste ao lado do código, em `tests/` da camada.

### Dependências externas (ADR-008)

Classifique todo pacote novo:

- **Wrapper em `shared`** — lib pura, pequena, trocável. Ponto único, API **estreitada**, nome
  **provider-neutro** (`getAvatarUrl`, não `getGravatarUrl`). Um módulo da API →
  `apps/api/src/shared/<capacidade>/` (import `#shared/*`); 2+ apps → `packages/shared`. Nomeie por
  capacidade (`text/`, `avatar/`), nunca `utils/`.
- **Repository/Adapter** — lib pesada com I/O (banco, storage, fila, cache, logger, crypto): atrás
  de um adapter em `infra/`; nada fora dele importa a lib, nem o tipo (reexporte alias, ex.
  `RedisClient`).
- **Deixar como está** — framework inseparável (Fastify, Zod, Nuxt/Vue/Pinia, Tailwind). No front,
  `hls.js` e `ofetch` ficam isolados por composable/api-client.

### API

- Base `/v1`; padrão `/modulo/recurso/:id` — ação extra só quando não cabe em verbo HTTP. Rota nova
  ou renomeada: o front que a chama muda no mesmo PR (`scripts/contrato-rotas.mjs` reprova).
- 200/201: objeto direto, sem envelope. Listas: `{ "data": [...], "meta": { "total", "page", "limit" } }`.
- Erro: `{ "error": { "code": "VIDEO_NOT_FOUND", "message": "..." } }`. O código vem de
  `ERROR_CODES` em `packages/shared` — código novo nasce lá, em **inglês**, `SUJEITO_ESTADO` em
  maiúsculas, chave igual ao valor (`error-codes.test.ts` reprova o resto). Web, admin e o error
  handler da api tipam por `Record<ErrorCode, …>`: código sem mensagem ou sem status não compila.
- Validação por JSON Schema nativo do Fastify.
- Auth: `Authorization: Bearer <access_token>`; WebSocket por `?token=` (limitação do browser) — e
  por isso URL é segredo no log (`sanitizeUrl`). Rotas 🔒 exigem `admin`.

### Migrations

- Geradas pelo drizzle a partir do schema (`db:generate`); schema sem migration reprova no push.
- **Expandir → migrar o código → contrair**, em releases separadas. Migration nova que apaga ou
  reescreve dado só passa com `-- fase-de-contracao: <motivo>` no topo.

### Shared (`packages/shared`)

Tipos, DTOs, enums, erros tipados e wrappers finos — **sem** use case nem lógica de negócio.
Mudança de contrato: verificar impacto em api, worker, web e admin; sinalizar breaking change.

### Frontend (`apps/web`, `apps/admin`)

- Lógica reutilizável em composable; estado global em store Pinia.
- **Admin — tema obrigatório** (`app/assets/css/theme/`, guia em `apps/admin/docs/theme.md`):
  - cores só por token `peach-*` e `status-*` — nunca hex, `gray-*`, `white`, `red-*` nos `.vue`;
  - tipografia `text-pl-*` (evite `text-sm`, `text-xs`, `text-2xl`);
  - tamanhos `size-pl-icon*`, `size-pl-media-*` (evite `size-4`, `size-12`);
  - padrão visual em 2+ lugares → classe `pl-*` em `theme/components.css`;
  - overlay/toast → `pl-toast-host`, `z-pl-toast` (evite `z-[60]`, `top-20`);
  - token novo → `theme/tokens.css` (`@theme`); carregamento só via `main.css`.

### Testes

Herda `qualidade/tdd`. Toda regra de `domain/` e todo use case têm teste; rotas via `app.inject`.

- **Padrão: teste simples, com dublê** (`*.test.ts`). É onde mora quase tudo, e é o que mede a
  cobertura (piso 80/80/70/80 — nunca baixe para passar).
- **Postgres real só no mínimo:** `*.db.test.ts` (PGlite + migrations de produção, sem Docker,
  `createTestDatabase()`). Só para o que um dublê não prova: constraint, `ON CONFLICT`, cascata.
- **Valkey/BullMQ real:** `*.int.test.ts` (testcontainers, Docker) — dedupe por jobId, contrato
  produtor × consumidor.
- Regra de negócio com caso em `negocio/casos/*.json` é provada contra esses casos, não contra
  exemplos inventados no teste.

## A régua do `/revisar`

Todo achado tem severidade, e a severidade tem **fonte**:

- 🔴 **bloqueia o merge** — só quando cita um item da tabela abaixo (que aponta o CONTEXT ou um ADR).
  Achado grave sem fonte não é 🔴: vira 🔵 com a sugestão de escrever a regra.
- 🟡 **corrigir antes do merge** — viola uma convenção desta skill ou uma RN de `negocio/`.
- 🔵 **sugestão** — gosto, legibilidade, oportunidade.

| #   | Bloqueante                                                                                   | Fonte                              |
| --- | -------------------------------------------------------------------------------------------- | ---------------------------------- |
| B1  | Objeto de mídia alcançável sem o gate (bucket/rota/URL pública, token não validado)          | CONTEXT regra 1 · ADR-007          |
| B2  | A API recebe o binário do vídeo (upload que não é presigned direto ao storage)               | CONTEXT regra 2                    |
| B3  | Rota HTTP que espera FFmpeg, ou enfileira transcode sem a guarda de job duplicado            | CONTEXT regra 3 · ADR-005          |
| B4  | Vídeo tocável fora de `status: ready`, ou falha esgotada sem `status: error` + `video.error` | CONTEXT regra 4                    |
| B5  | App importando outro app, ou api ↔ worker por outro caminho que não fila/pub-sub             | CONTEXT regra 5 · ADR-002          |
| B6  | Regra de negócio em `http/` ou `infra/`, ou módulo lendo o domínio de outro                  | CONTEXT regra 6                    |
| B7  | Credencial de storage no cliente; `access_token` fora da memória; refresh sem rotation       | CONTEXT regra 7 · ADR-006          |
| B8  | Código que muda por ambiente o que deveria vir de `STORAGE_*`                                | CONTEXT regra 8                    |
| B9  | Checagem de papel que quebra `admin ⊃ viewer`                                                | CONTEXT regra 9 · ADR-004          |
| B10 | Segredo, token ou URL com `?token=` em log, em erro devolvido ao cliente ou no repositório   | CONTEXT regra 7 · `.gitleaks.toml` |
| B11 | Migration destrutiva sem fase de contração, ou schema sem migration                          | §Migrations acima                  |
| B12 | `error.code` fora de `ERROR_CODES`                                                           | §API acima                         |

### Prova por tipo de PR do Dependabot

O Dependabot não passa pelo pre-push: o `pr.yml` roda a prova pelo que o bump toca (código →
lint, tipos, testes, `test:db`, knip, contrato, deriva de migration, build; Dockerfile → build das
imagens; workflow → actionlint; compose → config e imagens). O revisor completa:

| Bump                                         | Prova exigida antes do merge                                        |
| -------------------------------------------- | ------------------------------------------------------------------- |
| patch/minor de npm, actions, imagem de base  | CI verde                                                            |
| BullMQ, ioredis, `@aws-sdk/*`, Fastify, Nuxt | CI verde + prova completa da forja (`prova-comportamento.sh`)       |
| Postgres ou Valkey (compose)                 | CI verde + `scripts/dev-do-zero.sh` e `scripts/upgrade-com-dado.sh` |
| major de qualquer coisa                      | não mescla pelo PR: vira história com spike e ADR                   |

## DoR — pronto para começar

- História com **EF fechada** em `docs/especificacoes/` (roadmap em `docs/streaming-features.md`
  não é EF), forks respondidos e a RN de negócio citada.
- Tela: aponta o tema do admin, ou o fork "design desta tela" está decidido.

## DoD — pronto para liberar

- [ ] Convenções acima; nenhum 🔴 da régua
- [ ] `git push` verde no motor da forja (`.prova-pre-push.json` do commit)
- [ ] `/revisar` sem 🔴
- [ ] Contrato em `packages/shared` e `docs/api.md` atualizados se o endpoint mudou
- [ ] As-built da EF e `MATRIZ-DE-COMPLETUDE.md` atualizados

## Fluxo de trabalho

- **Branch:** `<tipo>/<slug>` em kebab-case ASCII, com o número da issue quando houver
  (`historia/42-legendas`, `bugfix/57-player-trava`). Tipos: `historia`, `tarefa`, `bugfix`,
  `hotfix`, `chore`, `docs`, `refactor`, `spike`. `feat/`/`fix/` são tipo de **commit**, não de
  branch — o pre-push reprova (`scripts/nome-da-branch.sh`).
- **Commit:** Conventional Commits em pt-BR — `<tipo>: <descrição minúscula>`, tipo da comunidade
  (`feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `build`), descrição começando por verbo no
  presente (adiciona, corrige, remove). Com issue: `(#N)` no fim.
- **PR:** `.github/PULL_REQUEST_TEMPLATE.md` — "Como foi provado" é saída real, nunca "passou".
- **Merge:** da história com `--no-ff` (linhagem da forja).
- **Ambientes:** dev `docker-compose.yml` (Garage, ADR-010); prod R2 + Cloudflare, trocado só por `STORAGE_*`.
- **Esteira:** `/forja <n>` → PR → `/revisar <#PR>` → merge humano.
- Projeto pessoal: não sugira multi-tenancy, billing ou escala enterprise sem pedido explícito.
