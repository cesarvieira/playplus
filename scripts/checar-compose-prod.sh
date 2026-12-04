#!/usr/bin/env bash
# Valida o docker-compose.prod.yml com valores FICTÍCIOS para cada `${VAR:?}`: o que se prova é a
# forma (YAML, chaves, interpolação), não os valores — esses moram na stack do Portainer.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
command -v docker >/dev/null || { echo "✗ docker ausente"; exit 2; }

for var in $(grep -oE '\$\{[A-Z][A-Z0-9_]*:\?' docker-compose.prod.yml | tr -d '${:?' | sort -u); do
  export "$var=ficticio"
done

if saida="$(docker compose -f docker-compose.prod.yml config --quiet 2>&1)"; then
  echo "OK: docker-compose.prod.yml interpola."
else
  echo "✗ docker-compose.prod.yml não interpola:"
  echo "$saida" | sed 's/^/    /'
  exit 1
fi
