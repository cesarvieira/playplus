# DEPLOY — publicar o Play+ em produção

Decisão: [ADR-011](../../adr/ADR-011-deploy-portainer-e-release-calver.md). Servidor: o Portainer
EE em `portainer.cesarvieira.dev` (Docker de um nó, Traefik na borda, Sentry self-hosted).

## Uma vez — antes do primeiro deploy

1. **Hosts.** Escolha os três (ex.: `play.`, `admin.play.`, `api.play.` em `cesarvieira.dev`) e
   aponte o DNS para o servidor. O Traefik emite os certificados sozinho.
2. **R2 + Worker de mídia.** Bucket privado, chave S3 e o Worker de `infra/media-gate` publicados
   ([media-gate-operations.md](../../media-gate-operations.md)). O `MEDIA_TOKEN_SECRET` do Worker é
   o MESMO da stack.
3. **Sentry.** No Sentry self-hosted, projetos `playplus-api`, `playplus-worker`, `playplus-web` e
   `playplus-admin`; anote os DSNs. Para sourcemaps, um auth token com `project:releases`.
4. **GHCR no Portainer.** As imagens são privadas: _Registries → ghcr.io_ com um token clássico do
   GitHub só com `read:packages` (o da oficina serve).
5. **Stack `playplus`** em _Stacks → Add stack → Repository_: este repositório, ref
   `refs/heads/main`, arquivo `docker-compose.prod.yml`. Ligue **GitOps updates → Webhook** e
   **Re-pull image**. Variáveis da stack (nunca no repositório):

   | Variável                                                                         | Valor                                                                      |
   | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
   | `IMAGEM_TAG`                                                                     | a primeira versão (o webhook sobrescreve a cada deploy)                    |
   | `BANCO_SENHA`                                                                    | `openssl rand -hex 24` (vai na URL de conexão: só hex)                     |
   | `WEB_HOST`, `ADMIN_HOST`, `API_HOST_PUBLICO`                                     | os hosts do passo 1, sem `https://`                                        |
   | `STORAGE_ENDPOINT`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY` | o R2                                                                       |
   | `CDN_BASE_URL`                                                                   | o host do Worker de mídia                                                  |
   | `MEDIA_TOKEN_SECRET`, `JWT_SECRET`, `DELEGATION_JWT_SECRET`, `M2M_SERVICE_TOKEN` | um `openssl rand -hex 32` **diferente** para cada (a api recusa repetidos) |
   | `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`                                        | o admin inicial                                                            |
   | `SENTRY_DSN_API`, `SENTRY_DSN_WORKER`, `SENTRY_DSN_FRONT`                        | do passo 3 (opcionais)                                                     |

6. **GitHub → Settings → Environments → `producao`**:
   - secret `PORTAINER_WEBHOOK` = a URL do webhook da stack;
   - secret `SENTRY_AUTH_TOKEN` (opcional);
   - variables `API_HOST_PUBLICO`, `STORAGE_ENDPOINT`, `SENTRY_URL`, `SENTRY_ORG`,
     `SENTRY_PROJECT_WEB`, `SENTRY_PROJECT_ADMIN`.
7. **Primeira release:** [FAZER-RELEASE.md](FAZER-RELEASE.md). Com o banco no ar, crie o admin uma
   vez: no Portainer, console do contêiner `api` → `node dist/infra/database/seed/run.js`.

## Como confirmar

- `curl https://<API_HOST_PUBLICO>/health` → `200` com `"version": "<a tag>"`.
- Portainer → stack `playplus`: `migrate` saiu com 0; `api`, `web`, `admin` healthy; `worker` running.
- `docker exec` não é preciso para nada disto.
