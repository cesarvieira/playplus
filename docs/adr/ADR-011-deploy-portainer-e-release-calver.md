# ADR-011: Deploy no Portainer por webhook e release CalVer por tag

**Data:** 2026-12-03
**Status:** Aceito
**Decide:** como o Play+ chega à produção, como se reverte e como se numera uma versão.

## Contexto

O Play+ não tinha caminho de produção: nenhum Dockerfile, stack ou workflow de deploy. A
documentação falava em systemd para o worker e em "o mesmo compose sem MinIO".

O servidor já existe e já roda outros projetos (lido no Portainer em 2026-12-03):

| O que           | Como está                                                                                    |
| --------------- | -------------------------------------------------------------------------------------------- |
| Portainer       | **EE**, um único nó Docker, **sem Swarm**                                                    |
| Stacks          | compose; as que fazem deploy (oficina, orcamento) puxam do Git e têm webhook                 |
| Borda           | **Traefik** (stack própria, 80/443), rede externa `proxy`, `letsencrypt`                     |
| Observabilidade | **Sentry self-hosted** no mesmo servidor                                                     |
| Modelo pronto   | a stack `oficina`: imagens no GHCR por sha, migrate one-shot, webhook + `/health` com versão |

O controlepostal e o epros usam Swarm (rollback automático por healthcheck, migrate como
`replicated-job`); aqui não há Swarm, e subir um só para o Play+ não se paga num servidor de um nó.

## Decisão

1. **Imagens no GHCR**, construídas pelo GitHub Actions — nunca no servidor:
   `playplus-{api,migrate,worker,web,admin}`, cada uma com a tag da versão e `sha-<commit>`.
   O admin recebe as URLs públicas como build args (a CSP dele as fixa no build).
2. **Stack compose no Portainer EE** (`docker-compose.prod.yml`, puxada do Git). Postgres 16,
   Valkey, `migrate`, `api`, `worker`, `web`, `admin`. Storage é o R2 e a mídia sai pelo Worker de
   borda (ADR-007) — fora da stack. Traefik roteia três hosts (`WEB_HOST`, `ADMIN_HOST`,
   `API_HOST_PUBLICO`), como no dev.
3. **Ordem garantida pelo compose:** `migrate` (one-shot) roda antes; `api` e `worker` só sobem com
   `service_completed_successfully`. O `migrate` faz **dump do banco** (`pg_dump -Fc`, volume
   `backups`, os 10 mais novos) antes de migrar; sem dump, sem migration.
4. **Release CalVer `vAAAA.MM.N`** (v2026.12.0, v2026.12.1…). `scripts/release.sh` mostra o que
   muda desde a tag anterior (commits, migrations, variáveis) e cria a **tag anotada** com as notas.
   O **push da tag dispara o deploy** (`deploy.yml`): imagens → webhook com `IMAGEM_TAG` → espera o
   `/health` responder com a versão nova → GitHub Release com as notas da tag. A tag precisa estar
   na `main`.
5. **Rollback = a tag anterior**, por `workflow_dispatch` (sem build). Migration não volta: toda
   migration destrutiva é contração de uma expansão já em produção (`-- fase-de-contracao:`, guarda
   no pre-push). Restaurar dump é o último recurso, manual (playbook).
6. **Sentry self-hosted**: DSN por serviço na stack; `release` = a versão; sourcemaps dos Nuxt só
   com `SENTRY_AUTH_TOKEN`.

## Alternativas consideradas

- **Swarm, como controlepostal/epros:** rollback automático e `start-first`. Rejeitado: um nó só, e o
  Portainer e as outras stacks do servidor são compose.
- **Deploy a cada merge na main:** rejeitado — publicar é decisão do humano (como na oficina).
- **Só `sha-` como versão (oficina):** rejeitado — a release no estilo do epros precisa de um número
  que leia como versão, com notas.
- **Cortes `release/AAAA-SS` e backport do epros:** fora (decisão do relatório de adoção).

## Consequências

- Primeira subida exige configurar a stack no Portainer e o environment `producao` no GitHub
  (playbook `DEPLOY.md`).
- Sem `start-first`: há uma janela de segundos entre a api velha parar e a nova responder.
- A imagem do admin é por ambiente (URLs na CSP). Trocar o host da api exige release nova.
- O dump fica no mesmo servidor do banco. Cópia fora dele (R2) não existe ainda.
