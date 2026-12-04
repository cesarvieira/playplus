#!/usr/bin/env bash
# ============================================================================
# forja-perfil.sh — o CONTRATO entre o Play+ e a forja.
#
# Diz ONDE estão as coisas do projeto. O QUE provar (lint, tipos, build, testes)
# é do forja-hooks.toml, que o pre-commit, o pre-push e o gate da tarefa leem.
#
# Layout padrão da forja 5.x, sem OVERLAY — nada a declarar:
#   docs/CONTEXT.md · docs/adr/ · docs/especificacoes/ · docs/processos/{EQUIPE.md,playbooks/}
#   .agents/skills/ · .tmp/ (workspace da máquina, no .gitignore)
# Dono da regra: forja/esteira/raiz.sh §4b.
# ============================================================================

# Onde fica o front, para os workflows que procuram telas e componentes. O Play+ tem dois:
# apps/web (viewer, :3001) e apps/admin (:3002) — o gate de navegação cobre o web.
FRONT_DIR="apps/web"

# docker-compose.yml de dev: postgres, valkey, minio, nginx (HLS) e o worker.
COMPOSE="docker-compose.yml"
API_PORT="${API_PORT:-3000}"
FRONT_PORT="${FRONT_PORT:-3001}"
API_BASE="http://127.0.0.1:$API_PORT"
FRONT_BASE="http://127.0.0.1:$FRONT_PORT"

# História no GitHub Issues (padrão da forja); tarefas no DAG local ($MOTOR/dag/).
FORJA_TAREFAS="${FORJA_TAREFAS:-local}"
# Uma branch, etapas verticais em série na árvore principal. Paralelo exigiria isolar a stack
# (portas e COMPOSE_PROJECT_NAME) por worktree — ainda não existe aqui.
FORJA_MODO="${FORJA_MODO:-serial}"

# ---------------------------------------------------------------------------
# ⛔ O QUE NÃO ENTRA AQUI
# ---------------------------------------------------------------------------
# Credencial, token, senha, string de conexão, chave do storage ou do JWT: moram no .env.
# O gate de navegação lê o usuário de teste de FORJA_TEST_USER e FORJA_TEST_PASS no
# AMBIENTE — sem eles, o veredito diz que não cobriu a área logada.
