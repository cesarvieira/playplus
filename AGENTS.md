# AGENTS.md — Play+

Formato [agents.md](https://agents.md/): um arquivo, qualquer ferramenta de IA.

## Leia antes de qualquer tarefa

**`forja/AGENTS.md`** — as quatro regras, o processo, o ciclo e a ⛔ Regra #0.

Ele é a fonte. Este arquivo não repete nenhum fato dele: fato duplicado é bug.
A fábrica em `forja/` é submódulo — **lida, nunca escrita**.

## Deste projeto

- **O que é verdade deste produto (e o que não pode ser violado):** `docs/CONTEXT.md`
- **Como se constrói aqui — arquitetura, API, front, tema do admin, commits, a régua do `/revisar`:** `.agents/skills/formato/SKILL.md`
- **Regras de negócio (vídeo, mídia, progresso), com casos executáveis:** `.agents/skills/negocio/SKILL.md`
- **Decisões (ADRs):** `docs/adr/` · baseline técnica: `docs/stack.md` · contrato: `docs/api.md`
- **Especificações:** uma EF por história em `docs/especificacoes/` (o ciclo no README de lá) · **playbooks e equipe:** `docs/processos/`
- **Onde está cada coisa para a fábrica:** `forja-perfil.sh` · **o que o gate prova:** `forja-hooks.toml`
- **Antes de rodar testes:** `.env` na raiz (`cp .env.example .env`); `pnpm install` baixa o
  submódulo `forja/` e liga os hooks (`scripts/preparar-repo.mjs`)

## Entregar uma história

`/forja <id>` — ou, sem o comando salvo:

> Entregue a história <id> seguindo `forja/esteira/motor/CONDUTOR.md`

## Revisar depois do PR, antes de mesclar

`/revisar <#PR>` — roda depois do PR aberto, num checkout da branch do PR, em sessão separada;
revisa e carimba.

> Revise <alvo> seguindo `forja/esteira/motor/REVISOR.md`

## Limpar o ambiente local

`/limpar [dias|--dry-run]` — worktrees e branches locais que o remoto já deu por mortos; pergunta
antes de apagar o que só envelheceu.

> Limpe o git e o ambiente de trabalho local seguindo `forja/esteira/motor/LIMPAR.md`
