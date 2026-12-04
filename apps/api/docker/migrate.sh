#!/bin/sh
# =============================================================================
# migrate.sh — o serviço `migrate` do docker-compose.prod.yml, antes da api subir:
#   1. dump do banco (pg_dump -Fc) em /backups, nomeado com a versão que vai entrar;
#   2. as migrations (node dist/infra/database/migrate.js).
# Sem dump, sem migration: se o pg_dump falhar, o deploy para aqui e a versão anterior segue no ar.
# Guarda os BACKUPS_MANTER (padrão 10) dumps mais novos. Restaurar: docs/processos/playbooks.
# =============================================================================
set -eu

DESTINO="${BACKUPS_DIR:-/backups}"
VERSAO="${APP_VERSION:-sem-versao}"

# Espera o banco: sem isto, um "connection refused" passaria por "banco vazio" e as migrations
# rodariam SEM dump — exatamente o que este script existe para impedir.
prazo=$(( $(date +%s) + ${BANCO_ESPERA_SEGUNDOS:-90} ))
until pg_isready -q -t 2 -d "$DATABASE_URL"; do
  if [ "$(date +%s)" -ge "$prazo" ]; then
    echo "[migrate] o Postgres não respondeu em ${BANCO_ESPERA_SEGUNDOS:-90}s — nada foi migrado"
    exit 1
  fi
  sleep 1
done

# Falha da consulta é falha do deploy (set -e), nunca "vazio".
tabelas="$(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -Atc "select count(*) from information_schema.tables where table_schema = 'public'")"

if [ "$tabelas" -gt 0 ]; then
  arquivo="$DESTINO/playplus-$(date -u +%Y%m%dT%H%M%SZ)-antes-de-$VERSAO.dump"
  echo "[migrate] dump antes das migrations: $arquivo"
  pg_dump --format=custom --no-owner --file="$arquivo.parcial" "$DATABASE_URL"
  mv "$arquivo.parcial" "$arquivo"
  ls -1t "$DESTINO"/playplus-*.dump 2>/dev/null | tail -n +"$(( ${BACKUPS_MANTER:-10} + 1 ))" | xargs -r rm -f
else
  echo "[migrate] banco vazio — sem dump"
fi

exec node dist/infra/database/migrate.js
