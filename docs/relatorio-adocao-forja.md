# Relatório — trocar o preator pela forja no Play+

> Data: 2026-11-27 · Escopo: análise, nada implementado ainda.
> Referências lidas: `epros-erp` (forja 5.2.0), `controlepostal` (5.2.1), `kinto` (2.10.0),
> `leilaodeumminuto` (3.2.0, migrou recentemente), `rola-um-filme` (3.3.0, fork).

## 0. Resumo executivo

1. **O preator 2.3.0 é um ramo morto.** A forja seguiu da mesma base até a **5.2.1** e não tem guia
   de migração do preator. Não é “renomear”: o contrato mudou (perfil, hooks, comandos, layout).
2. **Alvo recomendado: forja 5.2.1** (`siser-prosis/forja`, mesmo remoto do controlepostal/epros).
   O `rola-um-filme` usa um fork (`rrbertuolo21/forja`) — não seguir.
3. **O que mais muda:**
   - `preator-perfil.sh` (comandos de build/teste) → `forja-perfil.sh` (só _onde_ ficam as coisas)
     - `forja-hooks.toml` (_o que_ provar, um motor único para pre-commit, pre-push, gate e gate mestre);
   - hooks próprios → cópias finas do `githook.modelo.sh` + `.githooks/antes-do-motor.sh`;
   - `/entregar` → `/forja`, `/revisar` (agora sobre o PR já aberto) e `/limpar`;
   - tarefas viram DAG local (`FORJA_TAREFAS=local`), modo serial por padrão.
4. **Maior lacuna técnica do Play+ que os projetos resolvem:** testes com **banco real**
   (PGlite no controlepostal, testcontainers no kinto). Hoje o gate do Play+ só prova dublês.
5. **Maior lacuna de contexto:** `.preator/CONTEXT.md` está vazio (regras invioláveis “1. 2. 3.”),
   enquanto o `AGENTS.md` tem 178 linhas de fato duplicável. Os projetos maduros invertem isso.

---

## 1. Migração preator → forja (checklist)

### 1.1 Decisão de layout (precisa da sua escolha)

| Opção                                                                                                                                               | Quem usa                            | Prós                                                  | Contras                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **(a) `OVERLAY=".forja"`** — tudo numa pasta                                                                                                        | controlepostal, leilão, kinto, rola | Migração = `git mv .preator .forja`; igual aos irmãos | Marcado como **legado** no `perfil.exemplo.sh` da 5.x                                                      |
| **(b) layout padrão 5.x** — `docs/CONTEXT.md`, `docs/adr`, `docs/especificacoes`, `docs/processos/{EQUIPE.md,playbooks}`, `.agents/skills`, `.tmp/` | epros-erp                           | Caminho “oficial”; o Play+ já tem `docs/adr`          | `.agents/skills` já tem 8 skills antigas — o instalador não semeia `formato/negocio` por cima, mover à mão |

**Recomendação: (b).** O Play+ já tem `docs/adr` e `docs/` organizado; adotar o legado agora é
migrar duas vezes. Limpar as skills antigas de `.agents/skills/*-agent` junto (são do modelo
anterior ao preator).

### 1.2 Passos

1. `git config core.longpaths true` (Windows).
2. Remover o submódulo: `git submodule deinit -f preator && git rm -f preator && rm -rf .git/modules/preator`.
3. `git submodule add git@github.com:siser-prosis/forja.git forja` e fixar na 5.2.1.
4. **Salvar antes de apagar:** `.preator/tmp/historias/final/H01..H16.md` e
   `conversao-historias.md` (16 histórias convertidas das 37 issues — estão no gitignore, sem
   cópia em lugar nenhum). Virar issues `historia` ou mover para `docs/especificacoes/`.
5. Apagar `.preator/`, `preator-perfil.sh`, `.claude|.cursor/commands/{entregar,revisar}.md`,
   `.agents/workflows/*`, `.agents/rules/preator.md`, `.cursor/rules/preator.mdc`,
   `.github/ISSUE_TEMPLATE/tarefa.yml` (não existe mais desde a 3.0).
6. Fazer backup e **apagar** `.githooks/pre-commit` e `pre-push` — o instalador da forja só
   sobrescreve hooks com a marca do modelo; os atuais ficariam e não chamariam o motor.
7. `bash forja/adocao/instalar.sh` e `AGENTE=todos bash forja/adocao/ativar-agente.sh`.
8. Escrever `forja-perfil.sh` mínimo (modelo: `rola-um-filme/forja-perfil.sh`, 29 linhas) e
   `forja-hooks.toml` (modelo: `leilaodeumminuto/forja-hooks.toml`, stack quase idêntica). Ver §2.
9. Trocar o bloco `# >>> preator >>>` do `.gitignore` por `forja/adocao/gitignore.modelo`
   (`/.tmp/`, `.prova-*.json`, `.revisao-de-diff.json`).
10. Trocar `preator` → `forja` em `knip.json`, `.prettierignore`, `eslint.config.mjs`.
11. Trocar `scripts/ativar-githooks.mjs` pelo `scripts/preparar-repo.mjs` do leilão
    (init do submódulo se faltar + `core.hooksPath`, inerte fora do git/Docker).
12. Copiar `.gitleaks.toml` (`useDefault=true`, allowlist **por linha exata**).
13. Validar: `hooks.py checar`, `hooks.py rodar pre-push --plano`, `forja/esteira/capacidades.sh`,
    `forja/esteira/gates/prova-comportamento.sh .`.
14. README: pré-requisitos (Python ≥ 3.11 — cuidado com o stub da Microsoft Store —, gitleaks 8.x,
    `.env` na raiz, `git submodule update --init` após clone comum).
15. ADR-009 “Adoção da forja” (modelo: `leilaodeumminuto/docs/adr/ADR-018-adocao-da-forja.md`),
    registrando remoto, versão, layout e o que saiu do hook antigo.
16. Um commit só: `chore: substitui o preator pela forja 5.2.1` (como `rola-um-filme@1d82492`).

### 1.3 Variáveis do perfil

| preator 2.3.0 (hoje)                                                                                  | forja 5.2.1                                                                                                        |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `BUILD_CMD`, `TEST_CMD`, `TEST_COUNT_CMD`, `FRONT_BUILD`, `TYPECHECK_CMD`, `LINT_CMD`, `DEADCODE_CMD` | **Removidas** → etapas do `forja-hooks.toml`; contagem vira `minimo_de_testes = 1`                                 |
| `UPGRADE_MIGRATE_CMD`, `UPGRADE_SEED_CMD`, `UPGRADE_CONTAGEM_CMD`, `MAX_QUEBRADAS`                    | **Removidas** → etapa `somente_completo = true`                                                                    |
| `OVERLAY=".preator"`, `ESPEC_DIR`                                                                     | Omitir OVERLAY (layout b); `ESPEC_DIR` só se divergir                                                              |
| `FRONT_DIR`, `COMPOSE`, `API_PORT`, `FRONT_PORT`, `API_BASE`, `FRONT_BASE`                            | Mantidas (registrar o admin :3002 no CONTEXT)                                                                      |
| —                                                                                                     | Novas: `FORJA_MODO`, `FORJA_TAREFAS`, `HISTORIA_ORIGEM`, `CONTEXT_FILE`, `ADR_DIR`, `SKILLS_DIR`, `LIMPAR_STACK_*` |
| env `PREATOR_TEST_USER/_PASS`, `PREATOR_GITLEAKS_CONFIG`                                              | `FORJA_TEST_USER/_PASS`, `GITLEAKS_CONFIG` — nunca no perfil                                                       |

---

## 2. `forja-hooks.toml` proposto para o Play+

Princípio dos irmãos: **“o commit corrige, o push confere”**.

| Fase               | Etapas                                                                                                                                                                                                                | Origem              |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `[escopo]`         | regex por pacote: `api`, `worker`, `shared`, `web`, `admin`, `formatavel`, `knip`                                                                                                                                     | epros, leilão       |
| `pre_commit`       | `segredos` (embutida), `marcadores`, `lint-staged` (`escreve=true`), typecheck/test com `--filter=...[HEAD]`                                                                                                          | leilão, kinto       |
| `pre_push`         | guarda de segredos no range, prettier **por range** (script em `scripts/` — preserva a regra atual), lint, typecheck, `pnpm test` (`minimo_de_testes=1`), knip, `nuxt prepare` de **web e admin**, `test:db` (ver §3) | leilão + hook atual |
| `gate`             | eslint dos tocados + `vitest related` via `scripts/por-pacote.mjs`                                                                                                                                                    | leilão              |
| `somente_completo` | `dev-do-zero.sh` (compose down -v → up → migrate → `/health` api + worker), upgrade-com-dado (migrate + seed + contagem)                                                                                              | kinto, perfil atual |

Usar `forja = ">=5.2,<6"`, `corrige`, `motivo`, `exclusiva = "docker"` nas etapas com stack/FFmpeg.
Adicionar `scripts/por-pacote.mjs` como `entry` no `knip.json` (senão vira código morto).

---

## 3. Arquitetura e qualidade — o que adotar

Prioridade: **P0** = fazer junto com a migração · **P1** = próximo · **P2** = quando surgir.

| #   | Prática                                                                                                                          | Onde ver                                                                                    | Aplicar?                                                                                                                                                             | Prio |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| 1   | **Testes com Postgres real via PGlite** + migrations reais do drizzle, `*.db.test.ts`, `vitest --mode db`, `maxWorkers` limitado | `controlepostal/packages/db/src/client/create-database.ts`, `apps/api/vitest.config.ts`     | **Sim.** Sem Docker, roda no gate. Repositórios devem tipar pelo drizzle genérico, não por `postgres-js`. Diferente do controlepostal, pôr `test:db` **no pre-push** | P0   |
| 2   | Integração Valkey/MinIO/BullMQ real via testcontainers, com `congelar()` (pause) e gancho de pool para corridas                  | `kinto/apps/server/test/support/`                                                           | **Sim**, como etapa `somente_completo` (`*.valkey.test.ts`) — nenhum irmão tem BullMQ pronto                                                                         | P1   |
| 3   | Piso de cobertura comentado “nunca baixe para passar”; `main.ts`/scripts fora                                                    | `kinto/vitest.config.ts`                                                                    | Sim — o Play+ já tem threshold no shared; estender a api/worker                                                                                                      | P1   |
| 4   | **Códigos de erro no `packages/shared`** (`CODIGOS_ERRO`) com teste anti-divergência, consumidos por web/admin/worker            | `kinto/packages/contratos/src/erro.ts`, `controlepostal/apps/api/src/app/errors.ts`         | **Sim** — o AGENTS lista códigos, mas só em prosa                                                                                                                    | P1   |
| 5   | Etapa de contrato: falha se o front chama rota inexistente / se shared desalinhou das rotas Fastify                              | `epros-erp` etapas `contrato-verificar`, `contrato-rotas`                                   | Sim, adaptado (sem OpenAPI: checar schemas Fastify × tipos shared)                                                                                                   | P2   |
| 6   | Guarda de migration: `drizzle-kit check` + schema sem migration reprova; remoção exige fase de contração                         | `epros-erp` `modelo-sem-deriva`, `migration-contracao`                                      | **Sim** — o Play+ tem migrations destrutivas como risco declarado                                                                                                    | P1   |
| 7   | Logger com `redact` explícito (authorization, cookie, set-cookie, token de mídia) e `silent` em teste                            | `controlepostal/apps/api/src/app/logger.ts`                                                 | Sim — essencial com token assinado (ADR-007)                                                                                                                         | P1   |
| 8   | `refine` entre segredos do env (ex.: JWT ≠ chave de mídia) e tipo `Config` “nunca logar”                                         | `kinto/apps/server/src/config.ts`                                                           | Talvez — o `config/env.ts` já valida; acrescentar só o refine                                                                                                        | P2   |
| 9   | API espera o banco com backoff e migra na subida (ou serviço `migrate` separado no deploy)                                       | `kinto/.../esperar-banco.ts`, `controlepostal@e84bfa7`, `docker-stack.producao-migrate.yml` | Sim para api **e** worker                                                                                                                                            | P1   |
| 10  | Isolamento de stack por worktree (`COMPOSE_PROJECT_NAME` e portas derivados do caminho)                                          | `epros-erp/scripts/compose-env.sh`                                                          | Talvez — só se usar `FORJA_MODO=paralelo`                                                                                                                            | P2   |
| 11  | Hook do agente que pede confirmação antes de rodar testes na árvore principal (“verificação é dos hooks”)                        | `epros-erp/.claude/settings.json` + `scripts/agentes/confirmar-teste.mjs`                   | Talvez — economiza tempo, mas é preferência sua                                                                                                                      | P2   |
| 12  | Sentry com `release` = versão/sha, PII desligado, sourcemaps só no build da imagem                                               | `epros-erp/.../ConfiguracaoSentry.cs`                                                       | Sim — conferir os três pontos (api, worker, nuxt)                                                                                                                    | P2   |
| 13  | Deploy: migrate → app → smoke, rollback por sha anterior                                                                         | `leilaodeumminuto/.github/workflows/deploy.yml` (VPS por SSH, mais próximo do Play+)        | Sim, no modelo do leilão; Swarm do epros é demais                                                                                                                    | P2   |
| 14  | Roteiro de release: tag anotada, diff de `drizzle/` e `.env.example` desde a tag, dump antes de migrar                           | `kinto/docs/operacao/atualizar-release.md`                                                  | Sim (sem o zip)                                                                                                                                                      | P2   |

**Não adotar:** dublê-por-`NODE_ENV=test` do leilão (é exatamente a lacuna atual), cortes
`release/AAAA-SS` + backport do epros, wiki dupla do epros, integração Sentry→Jira, segredo no perfil
(o epros versiona um OAuth do Jira no `forja-perfil.sh` — anti-padrão).

---

## 4. Contexto, documentação e processo

| #   | Prática                                                                                                                                                                                                                                         | Onde ver                                                              | Aplicar?                                                                                                                                                                                                                                                 |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **`AGENTS.md` só ponteiro** (~35 linhas: `forja/AGENTS.md`, perfil, CONTEXT, comandos; “fato duplicado é bug”)                                                                                                                                  | todos                                                                 | **Sim (P0).** O conteúdo atual se divide: invariantes → `CONTEXT.md`; convenções de código e tema do admin → skill `formato`; o que o código já diz → apagar                                                                                             |
| 2   | **`CONTEXT.md` preenchido** — regras invioláveis numeradas com _por quê_, integrações com “onde está o adaptador”, decisões com link de ADR, fora de escopo, estado aponta para o board, `⟨confirmar⟩` no lugar de chute                        | `controlepostal/.forja/CONTEXT.md`, `rola-um-filme/.forja/CONTEXT.md` | **Sim (P0).** Candidatas: origin privado + token (ADR-007), upload direto por presigned, transcode assíncrono e idempotente (ADR-005), `409 VIDEO_NOT_READY`, admin ⊃ viewer (ADR-004), api↔worker só por fila, nunca app importa app, sem multi-tenancy |
| 3   | **Skill `formato`** com tabela “onde está cada convenção”, severidade 🔴/🟡/🔵 em que todo 🔴 cita invariante ou ADR, prova por tipo de PR do Dependabot, DoD                                                                                   | `epros-erp/.agents/skills/formato/SKILL.md`                           | **Sim (P0)** — é o ponto alto do epros; o `/revisar` passa a ter régua                                                                                                                                                                                   |
| 4   | Skill `negocio` curta: glossário termo → nome no código, RN numeradas citadas no código; casos executáveis `casos/*.json`                                                                                                                       | `kinto/.forja/skills/negocio`, `controlepostal/.forja/skills/negocio` | Sim, um arquivo (vídeo, sessão de mídia, progresso). Casos JSON: talvez, para `watch_progress` e status de vídeo                                                                                                                                         |
| 5   | EQUIPE.md                                                                                                                                                                                                                                       | leilão (preenchido, mantenedor único)                                 | Sim, mínimo; epros e controlepostal deixaram o molde vazio                                                                                                                                                                                               |
| 6   | **Especificação por história** `H<nn>-slug/EF.md` (§0 dados … §6 forks) + `AS-BUILT.md` com citações arquivo:linha; `MATRIZ-DE-COMPLETUDE.md`                                                                                                   | `controlepostal/.forja/especificacoes/`, `kinto/docs/as-built/`       | **Sim (P1).** `docs/streaming-features.md` é roadmap, não EF — cada história vira EF antes do código                                                                                                                                                     |
| 7   | **Forks** numerados na EF + tabela “Decisões registradas (fork, decisão, data, quem)”; tarefa de spec própria quando precisa medir                                                                                                              | `kinto` história #131 (`c2cdb82` → `f357f56` → `0625e75`)             | Sim                                                                                                                                                                                                                                                      |
| 8   | `historia.yml` único (sem `tarefa.yml`), label `historia`                                                                                                                                                                                       | leilão, rola                                                          | Sim (P0)                                                                                                                                                                                                                                                 |
| 9   | ADR com cabeçalho Status/Data/Decide/História/Emenda; validar numeração única num hook                                                                                                                                                          | epros (tem ADR-015/030/035 duplicados), kinto                         | Sim — o Play+ já tem o salto ADR-006 com nome fora do padrão (`adr-auth-ssr-m2m.md`): renomear                                                                                                                                                           |
| 10  | ADR de **merge commit obrigatório** (linhagem da forja; `git log --first-parent`, `git revert -m 1`) e ADR de **política de dependências** (Dependabot só sobe versão, major de plataforma vira spike com ADR, prazos para alerta de segurança) | `rola-um-filme/.forja/decisoes/ADR-004`, `ADR-005`                    | **Sim (P1)** — o histórico recente do Play+ é quase todo bump de Dependabot                                                                                                                                                                              |
| 11  | Branch `<tipo>/<n>-slug` (`historia/`, `tarefa/`, `bugfix/`; `feat/` é reprovado), commits Conventional em pt-BR com `#N`                                                                                                                       | epros (`protocolo-git.md`), rola                                      | Sim — combina com a regra de commit do AGENTS atual                                                                                                                                                                                                      |
| 12  | `PULL_REQUEST_TEMPLATE.md`: O que muda / Por quê / Como foi provado (saída real) / Atenção no merge                                                                                                                                             | `epros-erp/.github/`                                                  | Sim                                                                                                                                                                                                                                                      |
| 13  | Playbooks em caixa alta com verbo (`TRABALHAR-EM-WORKTREE.md`, `LIMPAR-AMBIENTE.md`)                                                                                                                                                            | epros                                                                 | Sim, sob demanda (ex.: `REPROCESSAR-VIDEO.md`, `ROTACIONAR-CHAVE-MIDIA.md`)                                                                                                                                                                              |
| 14  | `.git-blame-ignore-revs` para commits mecânicos (ex.: um futuro `pnpm format` do legado)                                                                                                                                                        | epros                                                                 | Sim, quando zerar o prettier                                                                                                                                                                                                                             |

---

## 5. CI

Os irmãos não repetem a prova completa no CI: o portão é o pre-push carimbado.
`controlepostal/.github/workflows/pr.yml` roda só **gitleaks no histórico da branch** e, para PRs do
**Dependabot** (que nunca passam pelo pre-push), os gates completos.

**Recomendação:** manter o `ci.yml` atual (é barato e cobre merge pela interface), mas
(1) acrescentar gitleaks, (2) garantir que PR de Dependabot rode tudo, e (3) não colocar o
submódulo no CI — se a forja for privada, isso exigiria credencial.

---

## 6. Ordem sugerida

1. **PR 1 — migração (P0):** §1 inteiro + `forja-hooks.toml` (§2) + AGENTS ponteiro + CONTEXT
   preenchido + skill `formato` + `historia.yml` + ADR-009. Resgatar H01–H16 antes.
2. **PR 2 — testes com banco real:** PGlite + `test:db` no pre-push.
3. **PR 3 — contratos e guardas:** códigos de erro no shared, redact do logger, guarda de migration.
4. **Depois:** ADRs de merge/dependências, EF + AS-BUILT nas próximas histórias, deploy migrate→smoke.

## Decisões em aberto (suas)

- Layout: padrão 5.x (recomendado) ou `.forja/` legado?
- Remoto: `siser-prosis/forja` via ssh ou https?
- `FORJA_MODO`: serial (padrão) ou paralelo com worktrees (exige isolamento de stack)?
- Destino das 16 histórias em `.preator/tmp`: viram issues já, ou EFs em `docs/especificacoes/`?
