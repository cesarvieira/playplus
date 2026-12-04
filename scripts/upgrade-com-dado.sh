#!/usr/bin/env bash
# ============================================================================
# upgrade-com-dado.sh — banco COM DADO → migrations novas → nenhuma linha perdida.
#
# O outro lado do "sobe do zero": a migration que aplica num banco vazio pode
# apagar conteúdo num banco de verdade (DROP COLUMN, recriar tabela, TRUNCATE
# esquecido). Esta etapa mede isso:
#
#   1. sobe um Postgres DESCARTÁVEL (contêiner próprio, dados em tmpfs, porta
#      livre) — o banco de dev do .env nunca é tocado;
#   2. num worktree do commit-base (merge-base com main), aplica as migrations
#      e o seed DAQUELE commit — schema e dado de ontem, coerentes entre si;
#   3. conta as linhas de todas as tabelas;
#   4. aplica as migrations do HEAD sobre esse banco;
#   5. reprova se alguma tabela do schema-base sumiu ou perdeu linhas.
#
# Usa `drizzle-kit migrate` puro, e não o script `db:migrate`: aquele encadeia o
# seed, e semear no meio da medição mudaria as contagens.
#
# ⚠️ O seed de hoje cria só o usuário admin: a prova cobre `users` com dado e as
# outras tabelas como "continuam lá". Um seed com vídeo, categoria e tag deixaria
# esta etapa capaz de pegar migration que apaga conteúdo.
#
# Precisa de Docker e do .env na raiz (para as outras variáveis que o env.ts da
# api valida; DATABASE_URL é sobrescrita aqui). Chamada pelo forja-hooks.toml
# (etapa `upgrade-com-dado`, somente_completo).
# ============================================================================
set -euo pipefail
# Git Bash no Windows reescreve "/var/lib/..." como caminho do Windows antes de chegar ao docker:
# a conversão fica desligada só nas chamadas ao docker (o shim do pnpm precisa dela).
dk() { MSYS_NO_PATHCONV=1 docker "$@"; }

RAIZ="$(git rev-parse --show-toplevel)"
cd "$RAIZ"

IMAGEM="postgres:16-alpine"           # a mesma do docker-compose.yml
NOME="playplus-upgrade-$$"
BASE_DIR="$RAIZ/.tmp/upgrade-base-$$"
PG_URL=""

limpar() {
  dk rm -f "$NOME" >/dev/null 2>&1 || true
  if [ -d "$BASE_DIR" ]; then
    git worktree remove --force "$BASE_DIR" >/dev/null 2>&1 || rm -rf "$BASE_DIR"
  fi
  git worktree prune >/dev/null 2>&1 || true
}
trap limpar EXIT

[ -f "$RAIZ/.env" ] || { echo "✗ .env ausente na raiz (cp .env.example .env)"; exit 2; }
command -v docker >/dev/null || { echo "✗ docker ausente"; exit 2; }

# ---- o commit-base: o schema "de ontem" ------------------------------------
BASE_REF="${UPGRADE_BASE_REF:-}"
if [ -z "$BASE_REF" ]; then
  for r in origin/main main; do
    if git rev-parse --verify -q "$r" >/dev/null; then BASE_REF="$r"; break; fi
  done
fi
BASE="$(git merge-base HEAD "$BASE_REF")"
echo "== upgrade com dado :: base $(git rev-parse --short "$BASE") ($BASE_REF) → HEAD $(git rev-parse --short HEAD)"

if git diff --quiet "$BASE" HEAD -- apps/api/drizzle; then
  echo "::pulou:: nenhuma migration nova desde a base"
  exit 0
fi

# ---- 1 · Postgres descartável ----------------------------------------------
dk run -d --rm --name "$NOME" \
  -e POSTGRES_USER=playplus -e POSTGRES_PASSWORD=playplus -e POSTGRES_DB=playplus \
  -p 127.0.0.1::5432 --tmpfs /var/lib/postgresql/data "$IMAGEM" >/dev/null
PORTA="$(dk port "$NOME" 5432/tcp | head -1 | sed 's/.*://')"
PG_URL="postgresql://playplus:playplus@127.0.0.1:$PORTA/playplus"
for _ in $(seq 1 60); do
  # pg_isready responde antes do initdb terminar; a query de verdade é o sinal.
  dk exec "$NOME" psql -U playplus -d playplus -Atc 'select 1' >/dev/null 2>&1 && break
  sleep 1
done
dk exec "$NOME" psql -U playplus -d playplus -Atc 'select 1' >/dev/null \
  || { echo "✗ o Postgres descartável não ficou pronto"; exit 2; }
echo "  postgres descartável em 127.0.0.1:$PORTA"

psql_q() { dk exec "$NOME" psql -U playplus -d playplus -Atc "$1"; }

contar() {  # uma linha "tabela=linhas" por tabela do schema public, em ordem
  local t
  for t in $(psql_q "select tablename from pg_tables where schemaname = 'public' order by 1"); do
    echo "$t=$(psql_q "select count(*) from \"$t\"")"
  done
}

migrar() {  # migrar <diretório da api>
  (cd "$1" && DATABASE_URL="$PG_URL" node ./node_modules/drizzle-kit/bin.cjs migrate)
}

# ---- 2 · schema e dado do commit-base --------------------------------------
git worktree add --detach "$BASE_DIR" "$BASE" >/dev/null
(cd "$BASE_DIR" && pnpm install --frozen-lockfile --prefer-offline --silent --filter "@playplus/api...")
# Commits antigos importam o shared compilado (dist/), sem a condição `development`.
(cd "$BASE_DIR" && pnpm --filter @playplus/shared run build >/dev/null)
migrar "$BASE_DIR/apps/api"
(cd "$BASE_DIR/apps/api" && DATABASE_URL="$PG_URL" \
  node --conditions=development --env-file="$RAIZ/.env" src/infra/database/seed/run.ts)

# ---- 3 · antes -------------------------------------------------------------
ANTES="$(contar)"
echo "  antes:  $(echo "$ANTES" | tr '\n' ' ')"

# ---- 4 · migrations do HEAD ------------------------------------------------
migrar "$RAIZ/apps/api"

# ---- 5 · depois: nada sumiu, nada encolheu ---------------------------------
DEPOIS="$(contar)"
echo "  depois: $(echo "$DEPOIS" | tr '\n' ' ')"

falhas=0
while IFS='=' read -r tabela n_antes; do
  [ -n "$tabela" ] || continue
  n_depois="$(echo "$DEPOIS" | grep -E "^$tabela=" | cut -d= -f2 || true)"
  if [ -z "$n_depois" ]; then
    echo "  ✗ $tabela: a tabela sumiu (tinha $n_antes linha(s))"; falhas=$((falhas + 1))
  elif [ "$n_depois" -lt "$n_antes" ]; then
    echo "  ✗ $tabela: $n_antes → $n_depois linha(s)"; falhas=$((falhas + 1))
  fi
done <<< "$ANTES"

if [ "$falhas" -gt 0 ]; then
  echo "REPROVADO: $falhas tabela(s) perderam dado na migration."
  exit 1
fi
echo "OK: nenhuma tabela do schema-base perdeu linhas."
