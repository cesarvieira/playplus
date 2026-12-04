# Matriz de completude

> **O que resta.** Uma linha por base técnica e por história, com o que já está construído (e onde)
> e o que falta. Atualizada a cada história fechada, junto com o as-built da EF.
> Última atualização: 2026-12-03 — adoção da forja (ADR-009); nenhuma história tem EF ainda.

## Base técnica

| Item                                          | Estado                          | Onde está                                                                                                               | O que falta                                                                                         |
| --------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Monorepo, lint, tipos, testes, knip           | ✅ construído                   | raiz, `forja-hooks.toml`                                                                                                | —                                                                                                   |
| Portões da forja (pre-commit, pre-push, gate) | ✅ construído                   | `forja-hooks.toml`, `.githooks/`, `scripts/`                                                                            | —                                                                                                   |
| Contrato de erro (`ERROR_CODES`)              | ✅ construído                   | `packages/shared/src/enums/error-code.ts`                                                                               | —                                                                                                   |
| Contrato de rotas (front × api)               | ✅ construído                   | `scripts/contrato-rotas.mjs`                                                                                            | só método + caminho; corpo e resposta seguem no typecheck                                           |
| Autenticação (JWT, refresh com rotation, SSR) | ✅ construído                   | `apps/api/src/modules/user/`, ADR-006                                                                                   | —                                                                                                   |
| Upload presigned e transcodificação HLS       | ✅ construído                   | `apps/api/src/modules/video/`, `packages/worker/`, ADR-005                                                              | —                                                                                                   |
| Origin privado + token de mídia               | ⚠️ parcial                      | api (`media-token`, `media/verify`), Caddy em dev, ADR-007                                                              | HLS nativo do iOS não renova o token (RN-M04)                                                       |
| Espera de dependências na subida              | ✅ construído                   | `packages/shared/src/retry/wait-for.ts`, api e worker                                                                   | —                                                                                                   |
| Logs sem segredo                              | ✅ construído                   | `apps/api/src/config/logger.ts`, `packages/worker/src/config/logger.ts`                                                 | —                                                                                                   |
| Sentry                                        | ⚠️ parcial                      | api e worker (`config/sentry.ts`), navegador dos dois Nuxt                                                              | SSR do Nuxt (Nitro) ainda não reporta                                                               |
| Postgres real nos testes                      | ✅ construído                   | `*.db.test.ts`, `apps/api/src/test/pglite.ts`                                                                           | —                                                                                                   |
| Valkey/BullMQ real nos testes                 | ✅ construído                   | `*.int.test.ts` (testcontainers)                                                                                        | —                                                                                                   |
| Guardas de migration                          | ✅ construído                   | `scripts/guarda-migrations.sh`, `scripts/upgrade-com-dado.sh`                                                           | seed só com o admin: o upgrade prova pouco dado                                                     |
| Dev do zero                                   | ✅ construído                   | `docker-compose.yml` (Garage, ADR-010), `scripts/dev-do-zero.sh`                                                        | —                                                                                                   |
| Produção (imagens, stack, deploy, release)    | ⚠️ construído, nunca exercitado | Dockerfiles por app, `docker-compose.prod.yml`, `.github/workflows/{imagens,deploy}.yml`, `scripts/release.sh`, ADR-011 | primeira configuração no Portainer e no GitHub (playbook DEPLOY.md); cópia do dump fora do servidor |

## Histórias

Nenhuma tem EF ainda: o refinamento de cada uma parte do rascunho em
[`_rascunho-preator/`](_rascunho-preator/) e da seção correspondente de
[`docs/streaming-features.md`](../streaming-features.md).

| História                                               | EF  | Construído | Bloqueio                      |
| ------------------------------------------------------ | --- | ---------- | ----------------------------- |
| #136 Admin edita os metadados do vídeo                 | —   | —          | —                             |
| #137 Espectador vê os metadados e filtra por categoria | —   | —          | —                             |
| #138 Perfis de família                                 | —   | —          | 🔒 bloqueada                  |
| #139 Classificação etária do perfil                    | —   | —          | 🔒 bloqueada                  |
| #140 Vídeo privado por perfil                          | —   | —          | —                             |
| #141 Retomar de onde o perfil parou                    | —   | —          | 🔒 bloqueada (RN-P03, RN-P04) |
| #142 Continuar Assistindo                              | —   | —          | —                             |
| #143 Minha Lista                                       | —   | —          | —                             |
| #144 Ficha do filme redesenhada                        | —   | —          | —                             |
| #145 Controles do player: velocidade e qualidade       | —   | —          | —                             |
| #146 Buscar no catálogo                                | —   | —          | —                             |
| #147 Admin sobe legendas                               | —   | —          | 🔒 bloqueada                  |
| #148 Espectador liga a legenda                         | —   | —          | —                             |
| #149 Thumbnail customizada                             | —   | —          | —                             |
| #150 Destaque na home (hero)                           | —   | —          | —                             |
| #151 Séries, temporadas e episódios                    | —   | —          | 🔒 bloqueada                  |
