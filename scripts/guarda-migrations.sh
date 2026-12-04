#!/usr/bin/env bash
# ============================================================================
# guarda-migrations.sh — duas guardas sobre as migrations do drizzle (apps/api/drizzle).
#
#   deriva     O schema (apps/api/src/infra/database/schema/) mudou e ninguém gerou a
#              migration. Roda `drizzle-kit generate` numa CÓPIA da pasta de migrations: se ele
#              gerar arquivo novo, o banco de produção não vai receber a mudança. Sem banco.
#
#   contracao  Migration NOVA no range que apaga ou reescreve dado (DROP, RENAME, troca de tipo,
#              SET NOT NULL, TRUNCATE, DELETE) sem o marcador `-- fase-de-contracao: <motivo>`.
#              Expandir → migrar o código → contrair, em releases separadas: o rollback de
#              imagem não desfaz migration, e a imagem anterior precisa rodar sobre o schema novo.
#              O marcador é a declaração de que a fase de expansão já foi para produção.
#
# Chamado pelo forja-hooks.toml (etapas `migrations-deriva` e `migrations-contracao`). O range
# vem de FORJA_HOOK_RANGE (o do pre-push); à mão, é o merge-base com main..HEAD.
# ============================================================================
set -euo pipefail

RAIZ="$(git rev-parse --show-toplevel)"
cd "$RAIZ"
MIGRATIONS="apps/api/drizzle"

deriva() {
  # Relativo a apps/api: o drizzle-kit cola o --out no diretório atual mesmo quando é absoluto.
  local rel=".tmp/guarda-deriva-$$"
  local copia="$RAIZ/$rel"
  mkdir -p "$copia"
  cp -R "$MIGRATIONS/." "$copia/"
  local antes depois saida
  antes="$(find "$copia" -maxdepth 1 -name '*.sql' | sort)"
  # O drizzle-kit sai 0 até quando o schema nem carrega: o veredito vem do que ele DIZ e do que
  # ele gera, nunca do código de saída.
  saida="$(cd apps/api && node ./node_modules/drizzle-kit/bin.cjs generate \
    --dialect postgresql --schema ./src/infra/database/schema.ts --out "../../$rel" 2>&1 || true)"
  depois="$(find "$copia" -maxdepth 1 -name '*.sql' | sort)"
  if [ "$depois" = "$antes" ] && ! grep -q "No schema changes" <<< "$saida"; then
    rm -rf "$copia"
    echo "✗ o drizzle-kit não conseguiu comparar o schema com as migrations:"
    echo "$saida" | tail -15 | sed 's/^/    /'
    return 2
  fi
  if [ "$depois" != "$antes" ]; then
    echo "✗ o schema mudou sem migration — o drizzle geraria:"
    comm -13 <(echo "$antes") <(echo "$depois") | while IFS= read -r nova; do
      sed 's/^/    /' "$nova" | head -40
      echo
    done
    rm -rf "$copia"
    echo "  gere e versione: pnpm --filter @playplus/api db:generate"
    return 1
  fi
  rm -rf "$copia"
  echo "OK: schema e migrations em dia."
}

contracao() {
  local range="${FORJA_HOOK_RANGE:-}"
  if [ -z "$range" ]; then
    local base=""
    for r in origin/main main; do
      git rev-parse --verify -q "$r" >/dev/null && { base="$(git merge-base HEAD "$r")"; break; }
    done
    range="$base..HEAD"
  fi
  local novas
  # Só o primeiro nível: drizzle/rollback/*.down.sql é destrutivo por definição e não é aplicado.
  novas="$(git diff --name-only --diff-filter=A "$range" -- "$MIGRATIONS" 2>/dev/null \
    | grep -E "^$MIGRATIONS/[^/]+[.]sql$" || true)"
  if [ -z "$novas" ]; then
    echo "::pulou:: nenhuma migration nova em $range"
    return 0
  fi

  local destrutivo='(DROP[[:space:]]+(TABLE|COLUMN|TYPE|INDEX|CONSTRAINT)|RENAME[[:space:]]+(COLUMN|TO)|ALTER[[:space:]]+COLUMN[^;]*[[:space:]]TYPE[[:space:]]|SET[[:space:]]+NOT[[:space:]]+NULL|TRUNCATE|DELETE[[:space:]]+FROM)'
  local falhas=0 f
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    if grep -E -i -q "$destrutivo" "$f" && ! grep -q -- '-- fase-de-contracao:' "$f"; then
      echo "✗ $f reescreve ou apaga dado sem '-- fase-de-contracao: <motivo>':"
      grep -E -i -n "$destrutivo" "$f" | sed 's/^/    /' | head -10
      falhas=$((falhas + 1))
    fi
  done <<< "$novas"

  if [ "$falhas" -gt 0 ]; then
    echo "  Separe em expandir (release N) e contrair (release N+1). Se a expansão já está em"
    echo "  produção, declare no topo do .sql:  -- fase-de-contracao: <o que já foi para o ar>"
    return 1
  fi
  echo "OK: $(echo "$novas" | grep -c .) migration(s) nova(s), nenhuma contração sem marcador."
}

case "${1:-}" in
  deriva) deriva ;;
  contracao) contracao ;;
  *) echo "uso: $0 deriva|contracao" >&2; exit 2 ;;
esac
