#!/usr/bin/env bash
# ============================================================================
# nome-da-branch.sh — a branch que sai da máquina segue `<tipo>/<slug>`.
#
#   tipo:  historia | tarefa | bugfix | hotfix | chore | docs | refactor | spike
#          (+ work, que as sessões do Claude Desktop criam sozinhas)
#   slug:  kebab-case ASCII, com o número da issue na frente quando houver
#          historia/42-legendas · bugfix/57-player-trava · chore/adotar-forja
#
# `feat/` e `fix/` reprovam de propósito: são tipo de COMMIT (Conventional Commits), e misturar as
# duas taxonomias é o que faz `git branch -r` virar sopa. `main` passa (é a base).
# Chamado pelo forja-hooks.toml (etapa `nome-da-branch`, pre-push).
# ============================================================================
set -uo pipefail

BRANCH="${1:-$(git rev-parse --abbrev-ref HEAD)}"

if [ "$BRANCH" = "main" ] || [ "$BRANCH" = "HEAD" ]; then
  echo "::pulou:: $BRANCH não é branch de trabalho"
  exit 0
fi

TIPOS='historia|tarefa|bugfix|hotfix|chore|docs|refactor|spike|work'
if printf '%s' "$BRANCH" | grep -Eq "^($TIPOS)/[a-z0-9]+(-[a-z0-9]+)*$"; then
  echo "OK: $BRANCH"
  exit 0
fi

echo "✗ branch fora do padrão: $BRANCH"
echo "  esperado: <tipo>/<slug> — tipo em {${TIPOS//|/, }}, slug em kebab-case ASCII"
echo "  ex.: historia/42-legendas · bugfix/57-player-trava · chore/atualiza-deps"
case "$BRANCH" in
  feat/*|fix/*) echo "  feat/ e fix/ são tipo de commit; para branch use historia/ ou bugfix/" ;;
esac
echo "  renomear: git branch -m <novo-nome>"
exit 1
