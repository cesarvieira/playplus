#!/usr/bin/env bash
# ============================================================================
# release.sh — prepara a release de produção (ADR-011), no estilo do epros: a versão é CalVer
# vAAAA.MM.N e a tag anotada é o gatilho do deploy.
#
#   bash scripts/release.sh            → mostra a próxima versão e o que muda desde a anterior
#   bash scripts/release.sh --criar    → além disso, cria a tag anotada (com as notas); NÃO empurra
#
# Depois: `git push origin vAAAA.MM.N` dispara .github/workflows/deploy.yml.
#
# O que ele confere e mostra, desde a última tag:
#   · você está na main, limpa e igual à origin/main (release sai só da main);
#   · os commits (viram as notas da release);
#   · migrations novas — e as destrutivas, que precisam da fase de contração;
#   · variáveis novas ou removidas no .env.example e no docker-compose.prod.yml — cadastre as
#     novas na stack do Portainer ANTES do push da tag, ou o compose recusa subir.
# ============================================================================
set -euo pipefail

RAIZ="$(git rev-parse --show-toplevel)"
cd "$RAIZ"
CRIAR=0
[ "${1:-}" = "--criar" ] && CRIAR=1

falha() { echo "✗ $*" >&2; exit 1; }

# ---- onde estamos ----------------------------------------------------------
[ "$(git rev-parse --abbrev-ref HEAD)" = "main" ] || falha "release sai só da main (você está em $(git rev-parse --abbrev-ref HEAD))"
git diff --quiet && git diff --cached --quiet || falha "há mudança não commitada"
git fetch -q origin main --tags
[ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ] || falha "a main local difere da origin/main — faça pull/push antes"

# ---- a próxima versão: vAAAA.MM.N ------------------------------------------
MES="v$(date +%Y.%m)"
ULTIMA_DO_MES="$(git tag -l "$MES.*" | sort -t. -k3 -n | tail -1)"
if [ -n "$ULTIMA_DO_MES" ]; then
  VERSAO="$MES.$(( ${ULTIMA_DO_MES##*.} + 1 ))"
else
  VERSAO="$MES.0"
fi
ANTERIOR="$(git tag -l 'v20*' --sort=-creatordate | head -1)"
[ -n "$(git tag -l "$VERSAO")" ] && falha "a tag $VERSAO já existe"
RANGE="${ANTERIOR:+$ANTERIOR..}HEAD"

echo "== release $VERSAO  (anterior: ${ANTERIOR:-nenhuma})"
[ -n "$ANTERIOR" ] && [ "$(git rev-parse "$ANTERIOR^{commit}")" = "$(git rev-parse HEAD)" ] \
  && falha "nada novo desde $ANTERIOR"

# ---- o que muda --------------------------------------------------------------
COMMITS="$(git log --no-merges --format='- %s (%h)' "$RANGE")"
echo
echo "## Commits"
echo "$COMMITS"

MIGRATIONS="$(git diff --name-only --diff-filter=A "$RANGE" -- apps/api/drizzle | grep -E '^apps/api/drizzle/[^/]+[.]sql$' || true)"
echo
echo "## Migrations novas"
if [ -z "$MIGRATIONS" ]; then
  echo "- nenhuma"
else
  while IFS= read -r m; do
    if grep -q -- '-- fase-de-contracao:' "$m"; then
      echo "- $m  ⚠️ CONTRAÇÃO: $(grep -m1 -- '-- fase-de-contracao:' "$m" | sed 's/.*fase-de-contracao: *//')"
    else
      echo "- $m"
    fi
  done <<< "$MIGRATIONS"
fi

chaves_env() { git show "$1:.env.example" 2>/dev/null | grep -oE '^#? ?[A-Z][A-Z0-9_]+=' | tr -d '# =' | sort -u; }
chaves_prod() { git show "$1:docker-compose.prod.yml" 2>/dev/null | grep -oE '\$\{[A-Z][A-Z0-9_]+' | tr -d '${' | sort -u; }
diferenca() {  # diferenca <antes> <depois>
  comm -13 <(echo "$1") <(echo "$2") | sed 's/^/+ /'
  comm -23 <(echo "$1") <(echo "$2") | sed 's/^/- /'
}
echo
echo "## Variáveis (.env.example)"
d="$(diferenca "$( [ -n "$ANTERIOR" ] && chaves_env "$ANTERIOR")" "$(chaves_env HEAD)")"
echo "${d:-  sem mudança}"
echo
echo "## Variáveis da stack (docker-compose.prod.yml) — as novas vão para o Portainer ANTES do push"
d="$(diferenca "$( [ -n "$ANTERIOR" ] && chaves_prod "$ANTERIOR")" "$(chaves_prod HEAD)")"
echo "${d:-  sem mudança}"

# ---- a tag -------------------------------------------------------------------
NOTAS="$VERSAO

## Commits
$COMMITS

## Migrations novas
$( [ -n "$MIGRATIONS" ] && echo "$MIGRATIONS" | sed 's/^/- /' || echo '- nenhuma')"

echo
if [ "$CRIAR" -eq 1 ]; then
  # verbatim: o padrão do git apaga as linhas que começam com # (os títulos das notas).
  git tag -a --cleanup=verbatim "$VERSAO" -m "$NOTAS"
  echo "✓ tag $VERSAO criada (anotada, com as notas). Para publicar:"
  echo "    git push origin $VERSAO"
else
  echo "Nada foi criado. Para criar a tag:  bash scripts/release.sh --criar"
fi
echo "Antes do push: prova completa verde (bash forja/esteira/gates/prova-comportamento.sh .),"
echo "e as variáveis novas cadastradas na stack do Portainer."
