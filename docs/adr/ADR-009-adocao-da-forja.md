# ADR-009: Troca do preator pela forja 5.2, no layout padrão

**Data:** 2026-11-28
**Status:** Aceito

## Contexto

O Play+ adotou o **preator 2.3.0** (submódulo `cesarvieira/preator`) como fábrica de
desenvolvimento assistido por IA: overlay `.preator/`, contrato `preator-perfil.sh` com os comandos
de build e teste, hooks `.githooks/pre-commit` e `pre-push` escritos à mão e os comandos
`/entregar` e `/revisar`.

O preator é um ramo que parou na 2.3.0. A **forja** (`siser-prosis/forja`), da mesma origem, seguiu
até a 5.2 e é a fábrica dos outros projetos do mantenedor (epros-erp, controlepostal, kinto,
leilaodeumminuto). Entre as duas o contrato mudou:

- o perfil deixou de dizer **o que provar** e passou a dizer só **onde ficam as coisas** (2.5);
- o que provar virou `forja-hooks.toml`, lido por um motor único no pre-commit, no pre-push, no
  gate da tarefa e no gate mestre (2.5);
- as tarefas passaram a um DAG local, e o modo padrão é serial (3.0 e 4.0);
- a fábrica deixou de ter pasta própria no projeto: cada coisa mora onde o repositório já guarda
  aquele tipo de coisa (5.0). `OVERLAY=".forja"` ficou como legado.

Não há guia de migração do preator — é uma adoção nova.

## Decisão

1. **Submódulo `forja/`** em `git@github.com:siser-prosis/forja.git`, fixado na **5.2.1**;
   `forja-hooks.toml` aceita `>=5.2,<6`.
2. **Layout padrão 5.x, sem `OVERLAY`:** `docs/CONTEXT.md`, `docs/adr/` (os ADRs continuam aqui),
   `docs/especificacoes/`, `docs/processos/{EQUIPE.md,playbooks/}`, `.agents/skills/{formato,negocio}`,
   `.tmp/` como workspace da máquina.
3. **Hooks = cópias do `githook.modelo.sh`**, que só chamam o motor e bloqueiam se a forja, o
   Python ≥ 3.11 ou o gitleaks faltarem. Princípio: o commit corrige (segredos, marcadores,
   lint-staged), o push confere (formatação do range, lint, typecheck, build do back e dos fronts,
   testes com `minimo_de_testes = 1`, knip). Typecheck, test e knip **saíram do pre-commit**.
4. **`AGENTS.md` vira roteador.** O conteúdo de domínio que estava nele foi dividido entre
   `docs/CONTEXT.md` (invariantes, stack, escopo) e a skill `formato` (convenções de código).
5. **Comandos** `/forja`, `/revisar` e `/limpar` para Claude, Cursor e Antigravity
   (`forja/adocao/ativar-agente.sh`). As skills antigas de `.agents/skills/*-agent` e
   `.agents/workflows/` saem — a forja traz os papéis em `forja/equipe/`.
6. **`scripts/preparar-repo.mjs`** no `prepare` substitui `scripts/ativar-githooks.mjs`: além de
   apontar `core.hooksPath`, baixa o submódulo se faltar.
7. **`.gitleaks.toml`** único para hook e CI, com allowlist estreita (fixtures da forja, marcador
   `at-least-32` dos segredos falsos de teste).

## Consequências

- Pré-requisitos locais novos: Python ≥ 3.11, gitleaks 8.x, `core.longpaths` no Windows
  (README § Pré-requisitos).
- O commit fica mais rápido; um erro de tipo ou teste vermelho só aparece no `git push`.
- `.prova-pre-push.json`, `.prova-comportamento.json` e `.revisao-de-diff.json` são carimbos locais,
  no `.gitignore`.
- O CI segue o modelo da oficina (`.github/workflows/pr.yml`, sem o submódulo): o portão é o
  pre-push; o PR varre segredos no histórico da branch e, só nos PRs do Dependabot (que nenhum hook
  validou), roda a prova pelo que o bump toca — código, imagens, workflows ou compose. O antigo
  `ci.yml`, que repetia lint, typecheck, test e knip em todo PR, saiu.
- As 16 histórias convertidas no preator são as issues #136–#151 (textos atualizados para os
  caminhos da forja); o rascunho da conversão fica em `docs/especificacoes/_rascunho-preator/`.
- O upgrade com dado, que o perfil do preator declarava em `UPGRADE_*`, virou a etapa
  `upgrade-com-dado` (`somente_completo`, `scripts/upgrade-com-dado.sh`): Postgres descartável em
  contêiner próprio, schema e seed do commit-base, migrations do HEAD, nenhuma tabela pode perder
  linhas. Diferente do preator, não usa o banco de dev do `.env`.
- O pre-push repete `segredos` e `marcadores` no range (o `--no-verify` do commit passa por fora
  do pre-commit), e o `build-back` só roda quando api, shared ou worker mudam.
- Nova etapa `dev-do-zero` (`somente_completo`, `scripts/dev-do-zero.sh`): infra do compose em
  projeto próprio e portas livres, migrations e seed num banco vazio, api `/health` 200 e worker
  conectado. Ao ser escrita ela expôs que `minio/minio` saiu do Docker Hub; o storage de dev foi
  trocado pelo Garage ([ADR-010](./ADR-010-storage-dev-garage.md)) e a etapa passa.
- Ficou para depois: testes com Postgres real e um seed com conteúdo (hoje só o admin), sem o qual
  o upgrade prova `users` com dado e as outras tabelas apenas como "continuam lá".
