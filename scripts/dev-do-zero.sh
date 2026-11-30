#!/usr/bin/env bash
# ============================================================================
# dev-do-zero.sh — o ambiente sobe do NADA: volumes vazios → migrations → seed →
# API com /health 200 → worker conectado. Depois derruba tudo.
#
# É a prova de que um clone novo (ou um deploy num servidor vazio) funciona:
# migration que só aplica sobre o banco de alguém, seed que depende de dado que
# não existe, env que a api ou o worker exigem e ninguém documentou.
#
# Isolado do dev: projeto compose próprio (playplus-zero-<pid>), portas livres
# em 127.0.0.1 (scripts/compose.zero.yml) e `down -v` no fim — os volumes do dev
# nunca são tocados. Só a infra vem do compose (postgres, valkey, garage); api e
# worker rodam no host, como no `pnpm dev`, com DATABASE_URL, VALKEY_URL e
# STORAGE_* apontando para essa infra. O resto do env vem do .env da raiz.
#
# Precisa de Docker, do .env na raiz e de FFmpeg no PATH (o worker o confere na
# subida). Chamada pelo forja-hooks.toml (etapa `dev-do-zero`, somente_completo).
# ============================================================================
set -euo pipefail

RAIZ="$(git rev-parse --show-toplevel)"
cd "$RAIZ"

PROJ="playplus-zero-$$"
LOGS="$RAIZ/.tmp/dev-do-zero-$$"
API_PID=""
WORKER_PID=""

dc() { docker compose -p "$PROJ" -f docker-compose.yml -f scripts/compose.zero.yml "$@"; }

parar() {  # parar <pid> — o node roda sob o bash; taskkill derruba a árvore no Windows
  local pid="$1"
  [ -n "$pid" ] || return 0
  kill "$pid" >/dev/null 2>&1 || true
  if command -v taskkill >/dev/null 2>&1; then
    local winpid
    winpid="$(cat "/proc/$pid/winpid" 2>/dev/null || true)"
    [ -n "$winpid" ] && taskkill //F //T //PID "$winpid" >/dev/null 2>&1 || true
  fi
  wait "$pid" 2>/dev/null || true
}

limpar() {
  local rc=$?
  parar "$WORKER_PID"
  parar "$API_PID"
  dc down -v --remove-orphans >/dev/null 2>&1 || true
  if [ "$rc" -ne 0 ] && [ -d "$LOGS" ]; then
    for f in "$LOGS"/*.log; do
      [ -f "$f" ] || continue
      echo "── últimas linhas de $(basename "$f") ──"
      tail -20 "$f"
    done
  fi
  rm -rf "$LOGS"
}
trap limpar EXIT

[ -f "$RAIZ/.env" ] || { echo "✗ .env ausente na raiz (cp .env.example .env)"; exit 2; }
command -v docker >/dev/null || { echo "✗ docker ausente"; exit 2; }
mkdir -p "$LOGS"

porta() { dc port "$1" "$2" | head -1 | sed 's/.*://'; }
porta_livre() { node -e "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})"; }

# ---- 1 · infra do zero -----------------------------------------------------
echo "== dev do zero :: projeto compose $PROJ"
# A chave de fixture vale também para o compose (o Garage a importa na subida): o .env de quem
# roda pode ainda ter a chave antiga do MinIO, que o Garage recusa.
export STORAGE_BUCKET="playplus"
export STORAGE_ACCESS_KEY="GK706c6179706c75732d646576"
export STORAGE_SECRET_KEY="706c6179706c7573706c6179706c7573706c6179706c7573706c6179706c7573"
dc up -d --wait postgres valkey garage
dc run --rm garage-init >/dev/null

PG="$(porta postgres 5432)"; VK="$(porta valkey 6379)"; S3="$(porta garage 3900)"
API_PORT="$(porta_livre)"
echo "  postgres :$PG · valkey :$VK · garage :$S3 · api :$API_PORT"

# O env do .env, com a infra trocada pela desta prova. SENTRY_DSN vazio: falha aqui não é
# incidente de produção.
export DATABASE_URL="postgresql://playplus:playplus@127.0.0.1:$PG/playplus"
export VALKEY_URL="redis://127.0.0.1:$VK"
export STORAGE_ENDPOINT="http://127.0.0.1:$S3"
export API_PORT API_HOST="127.0.0.1" SENTRY_DSN=""

# ---- 2 · migrations e seed num banco vazio --------------------------------
(cd apps/api && node ./node_modules/drizzle-kit/bin.cjs migrate)
(cd apps/api && node --conditions=development --env-file="$RAIZ/.env" src/infra/database/seed/run.ts)

# ---- 3 · API: /health 200 com banco e valkey ok ---------------------------
(cd apps/api && exec node --conditions=development --env-file="$RAIZ/.env" src/server.ts) \
  > "$LOGS/api.log" 2>&1 &
API_PID=$!

saude=""
for _ in $(seq 1 60); do
  kill -0 "$API_PID" 2>/dev/null || { echo "✗ a API morreu na subida"; exit 1; }
  saude="$(curl -s -w ' %{http_code}' "http://127.0.0.1:$API_PORT/health" 2>/dev/null || true)"
  case "$saude" in *" 200") break ;; esac
  sleep 1
done
case "$saude" in
  *" 200") echo "  ✓ api /health 200 · ${saude% 200}" ;;
  *) echo "✗ api /health não respondeu 200 em 60s (último: ${saude:-sem resposta})"; exit 1 ;;
esac

# ---- 4 · worker: confere postgres, valkey, garage e ffmpeg e entra na fila --
(cd packages/worker && exec node --conditions=development --env-file="$RAIZ/.env" src/index.ts) \
  > "$LOGS/worker.log" 2>&1 &
WORKER_PID=$!

for _ in $(seq 1 60); do
  grep -q 'Worker BullMQ em execução' "$LOGS/worker.log" 2>/dev/null && break
  kill -0 "$WORKER_PID" 2>/dev/null || { echo "✗ o worker morreu na subida (FFmpeg no PATH?)"; exit 1; }
  sleep 1
done
grep -q 'Worker BullMQ em execução' "$LOGS/worker.log" \
  || { echo "✗ o worker não ficou pronto em 60s"; exit 1; }
echo "  ✓ worker conectado (postgres, valkey, garage, ffmpeg) e consumindo a fila"

echo "OK: o ambiente sobe do zero."
