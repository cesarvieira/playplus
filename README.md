# ✨ Play+

<div align="center">

### Um cantinho especial para guardar histórias.

Filmes, séries e momentos reunidos em um único lugar. 🎬

</div>

## 🌙 Sobre o projeto

Play+ nasceu de uma ideia simples:

Criar um espaço privado, bonito e confortável para guardar aquilo que queremos assistir, revisitar e lembrar.

Não é sobre ter milhares de títulos.
Não é sobre competir com grandes plataformas.

É sobre criar uma experiência tranquila, pessoal e feita para quem valoriza suas próprias histórias. ✨

## 🎞️ Uma nova forma de assistir

Com o Play+, cada filme e cada episódio encontra seu lugar.

Você pode começar uma história hoje, parar quando precisar e voltar depois exatamente de onde parou.

Porque boas histórias não precisam ser apressadas. 💙

## 🏡 Feito para ser pessoal

Este projeto nasceu como um laboratório de aprendizado, curiosidade e criatividade.

Um espaço para explorar ideias, construir algo do zero e transformar uma pequena vontade em algo real.

Um projeto pessoal, feito com cuidado.

## ✨ O que o Play+ representa

🎬 Histórias organizadas
🌙 Experiências simples
🔒 Privacidade
💙 Liberdade
🚀 Aprendizado contínuo

## 🚀 Como iniciar o projeto

### Pré-requisitos

- [Node.js](https://nodejs.org/) ≥ 24
- [pnpm](https://pnpm.io/) 9.x (o projeto usa `packageManager: pnpm@9.15.4`)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (ou Docker Engine + Compose)
- **FFmpeg** — obrigatório para o worker de transcodificação HLS (roda no host, não no Docker Compose atual)

| SO                    | Comando                   |
| --------------------- | ------------------------- |
| Windows (Scoop)       | `scoop install ffmpeg`    |
| Windows (Chocolatey)  | `choco install ffmpeg`    |
| macOS (Homebrew)      | `brew install ffmpeg`     |
| Linux (Debian/Ubuntu) | `sudo apt install ffmpeg` |

Confirme com `ffmpeg -version` antes de subir o worker. Caminho customizado: `FFMPEG_PATH` no `.env` (opcional; default `ffmpeg` no PATH).

Para os hooks de git (motor da [forja](forja/README.md), submódulo em `forja/`):

- **Python ≥ 3.11** executável de verdade — no Windows, desligue o stub da Microsoft Store em _Aliases de execução de aplicativo_
- **[gitleaks](https://github.com/gitleaks/gitleaks) 8.x** no PATH (`scoop install gitleaks`)
- No Windows: `git config --global core.longpaths true`

Sem eles o `pre-commit` e o `pre-push` **bloqueiam** com a instrução — portão que se desliga sozinho não é portão.

### 1. Instalar dependências

```bash
git clone --recurse-submodules <url-do-repo>   # ou, depois de um clone comum:
git submodule update --init forja
pnpm install
```

O `pnpm install` também baixa o submódulo `forja/` se faltar e aponta `core.hooksPath` para `.githooks` (`scripts/preparar-repo.mjs`). O que cada hook prova está em [`forja-hooks.toml`](forja-hooks.toml).

### 2. Configurar variáveis de ambiente

Copie o template e ajuste os valores sensíveis:

```bash
cp .env.example .env
```

Edite `.env` e defina pelo menos `JWT_SECRET` (≥ 32 caracteres), `M2M_SERVICE_TOKEN`, `DELEGATION_JWT_SECRET` e `ADMIN_SEED_PASSWORD`. O arquivo `.env` não é versionado.

### 3. HTTPS local com mkcert + Caddy (auth cross-origin do admin)

O refresh token usa `SameSite=None; Secure` — só funciona com **HTTPS** em dev. Necessário para testar o [ADR-006](docs/adr/ADR-006-auth-ssr-m2m-token-rotation.md) localmente.

Neste modo o **Caddy** (container) é o único ponto que termina TLS: escuta em `:443` e faz reverse proxy para os dev servers, que rodam no host bindados em `127.0.0.1` (sem exposição na LAN, alcançados via `host.docker.internal`). Por isso as URLs ficam **sem porta**. O storage (Garage) é servido pelo próprio Caddy em `storage.playplus.localhost`.

**3.1. Instalar o mkcert**

| SO                   | Comando                                                                                |
| -------------------- | -------------------------------------------------------------------------------------- |
| Windows (Chocolatey) | `choco install mkcert`                                                                 |
| Windows (Scoop)      | `scoop bucket add extras && scoop install mkcert`                                      |
| macOS (Homebrew)     | `brew install mkcert`                                                                  |
| Linux                | [Instruções no repositório mkcert](https://github.com/FiloSottile/mkcert#installation) |

**3.2. Instalar a CA local**

```bash
mkcert -install
```

Confirme o prompt do sistema. O browser passará a confiar nos certificados gerados.

**3.3. Configurar hosts locais**

Edite `C:\Windows\System32\drivers\etc\hosts` (Windows, como administrador) ou `/etc/hosts` (macOS/Linux):

```text
127.0.0.1 admin.playplus.localhost api.playplus.localhost storage.playplus.localhost web.playplus.localhost
```

**3.4. Gerar certificados**

Na raiz do repositório:

```bash
mkdir certs
mkcert -cert-file certs/playplus.pem -key-file certs/playplus-key.pem admin.playplus.localhost api.playplus.localhost storage.playplus.localhost web.playplus.localhost localhost 127.0.0.1
```

A pasta `certs/` não é versionada (`.gitignore`).

**3.5. Ajustar `.env` para HTTPS**

Descomente e configure no `.env`:

```env
# O TLS é sempre do Caddy, que lê os certs direto de ./certs (montados no
# container). A API sempre serve HTTP atrás do proxy.
COOKIE_SECURE=true
COOKIE_SAME_SITE=none
COOKIE_DOMAIN=api.playplus.localhost
CORS_ADMIN_ORIGIN=https://admin.playplus.localhost
STORAGE_ENDPOINT=https://storage.playplus.localhost
NUXT_PUBLIC_API_URL=https://api.playplus.localhost/v1
NUXT_PUBLIC_WS_URL=wss://api.playplus.localhost/v1/ws
NUXT_PUBLIC_WEB_URL=https://web.playplus.localhost
NUXT_API_INTERNAL_BASE_URL=http://127.0.0.1:3000/v1
```

`NUXT_API_INTERNAL_BASE_URL` usa loopback aqui porque em dev os apps rodam no host; em produção containerizada (mesmo Compose) deve apontar para o nome do serviço da API, ex.: `http://api:3000/v1`.

O Garage serve HTTP internamente — API S3 na 3900, website mode (leitura sem assinatura) na 3902 — e é exposto via TLS pelo Caddy em `storage.playplus.localhost`. As presigned URLs são assinadas para esse host (`STORAGE_ENDPOINT`); o Caddy manda PUT e chamadas assinadas à 3900 e as leituras, depois do gate de mídia (ADR-007), à 3902. O CORS do storage também é do Caddy. Requer `mkcert -install` no host para que API e worker confiem no certificado servido pelo Caddy. Detalhes e diferenças em relação ao MinIO: [ADR-010](docs/adr/ADR-010-storage-dev-garage.md).

**3.6. Subir com HTTPS (Caddy)**

```bash
docker compose up -d   # inclui o serviço caddy (portas 80/443)
pnpm dev               # dev servers bindam em 127.0.0.1; o Caddy os expõe via TLS
```

URLs esperadas (sem porta — o Caddy resolve):

- Web (viewer): `https://web.playplus.localhost`
- Admin: `https://admin.playplus.localhost`
- API: `https://api.playplus.localhost/v1`
- Storage: `https://storage.playplus.localhost`
- Painel do Garage (`garage-ui`): `http://localhost:3909` — login com `GARAGE_ADMIN_TOKEN` (padrão `playplus-dev`)

**3.7. Verificar**

- Cadeado válido no browser (sem aviso de certificado)
- DevTools → Application → Cookies: `refresh_token` em `api.playplus.localhost` após login

### 4. Subir a infraestrutura local

Na raiz do repositório:

```bash
docker compose up -d
```

Isso sobe **PostgreSQL**, **Valkey**, **Garage** (storage S3, ver abaixo), o painel **garage-ui** e o **Caddy** (reverse proxy TLS em `:80`/`:443`, ver seção 3).

O Garage cria sozinho, na primeira subida, o layout do nó, o bucket `STORAGE_BUCKET` e a chave `STORAGE_ACCESS_KEY`/`STORAGE_SECRET_KEY` do `.env`; o serviço one-shot `garage-init` liga o website mode no bucket e sai. Portas no host (só `127.0.0.1`): `3900` (API S3, sempre assinada) e `3909` (painel). A chave precisa estar no formato do Garage (`GK` + 24 hex, segredo de 64 hex) — **quem tem `.env` da época do MinIO** (`minioadmin`) deve copiar o par novo do `.env.example`, senão o Garage não sobe.

Para conferir que um clone novo sobe do zero (infra isolada em portas livres, migrations, seed, api e worker): `bash scripts/dev-do-zero.sh`.

Para parar a infra:

```bash
docker compose down
```

**Produção — mesmo Caddyfile, outro domínio.** Nada de hostname fica hardcoded: o `Caddyfile` monta todos os hosts a partir de `APP_DOMAIN` e lê TLS/upstreams de variáveis. Em produção, defina no `.env`:

```env
APP_DOMAIN=playplus.com.br
CADDY_TLS=ops@playplus.com.br        # e-mail ACME → HTTPS automático (Let's Encrypt)
WEB_UPSTREAM=web:3000                # apps como serviços do compose (não host.docker.internal)
ADMIN_UPSTREAM=admin:3000
API_UPSTREAM=api:3000
```

E ajuste as URLs dos apps para o domínio real (`NUXT_PUBLIC_*`, `CORS_ADMIN_ORIGIN`, `COOKIE_DOMAIN`, `STORAGE_ENDPOINT`). Sem `CADDY_TLS` de arquivo, o Caddy obtém e renova os certificados sozinho — dispensa mkcert. Em dev, os defaults (`playplus.localhost` + mkcert + `host.docker.internal`) já vêm embutidos no compose.

### 5. Aplicar migrations do banco (API)

Com PostgreSQL no ar e `.env` configurado na raiz, aplique as migrations Drizzle da API:

```bash
pnpm db:migrate
```

### 6. Rodar o monorepo em desenvolvimento

Com a infra no ar (Caddy incluso, seção 4):

```bash
pnpm dev          # dev servers bindam em 127.0.0.1; o Caddy os expõe via HTTPS
```

O Turbo executa o script `dev` de cada app/package em paralelo — **API**, **worker** (fila BullMQ + FFmpeg HLS), web e admin.

URLs em dev (ver seção 3.6): `https://web.playplus.localhost` (viewer) e `https://admin.playplus.localhost` (admin).

Ordem recomendada: infra Docker → migrations → FFmpeg instalado → `pnpm dev`. O worker conecta PostgreSQL, Valkey e o storage (Garage) via `.env`, valida FFmpeg no startup e consome jobs `video.transcode`.

Para subir apenas o worker:

```bash
pnpm --filter @playplus/worker dev
```

### Worker em produção

Em produção o worker deve reiniciar automaticamente (`Restart=on-failure` no systemd ou `restart: unless-stopped` no Docker). Opcional: `SENTRY_DSN` para alertas de falha terminal. Detalhes em [docs/worker-operations.md](docs/worker-operations.md).

### Comandos úteis

```bash
pnpm lint          # ESLint em todo o monorepo
pnpm typecheck     # TypeScript (tsc --noEmit)
pnpm test          # Vitest — a suíte principal, com dublês (rápida)
pnpm test:db       # Postgres real via PGlite (*.db.test.ts) — sem Docker
pnpm test:int      # Valkey/BullMQ reais via testcontainers (*.int.test.ts) — precisa de Docker
pnpm knip          # exports e dependências não utilizadas
pnpm build         # build de todos os packages
```

## 📚 Documentação

- [Stack e decisões técnicas](docs/stack.md)
- [Estrutura de pastas](docs/folder-structure.md)
- [Contratos da API](docs/api.md)
- [Operação do worker](docs/worker-operations.md)
- [ADR-006 — Auth SSR + M2M](docs/adr/ADR-006-auth-ssr-m2m-token-rotation.md)
- [Checklist E2E auth (ADR-006)](docs/checklist-auth-ssr-m2m.md)

---

## Rotação manual — `M2M_SERVICE_TOKEN`

Procedimento **Opção A** (manual, sem dual-token). Execute também rotação de `DELEGATION_JWT_SECRET` se houver suspeita de vazamento dos dois secrets juntos.

### Quando rotacionar

- Token exposto em log, backup de `.env`, CI ou repositório
- Incidente de segurança no host do admin
- Rotação periódica de boa higiene (opcional, projeto pessoal)

### Passos

1. **Gerar novos valores** (≥ 32 caracteres cada):

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Repita para `M2M_SERVICE_TOKEN` e, se necessário, `DELEGATION_JWT_SECRET`.

2. **Atualizar `.env`** na raiz (API e admin leem o mesmo arquivo em dev):

   ```env
   M2M_SERVICE_TOKEN=<novo>
   DELEGATION_JWT_SECRET=<novo-se-aplicável>
   ```

3. **Produção:** atualizar secrets no host/container do **admin** e da **API** — ambos devem coincidir.

4. **Reiniciar processos** — API e admin Nitro carregam env na subida:

   ```bash
   # dev: parar e subir de novo
   pnpm dev
   ```

5. **Validar** — checklist item 2 e 7 em [docs/checklist-auth-ssr-m2m.md](docs/checklist-auth-ssr-m2m.md):
   - SSR `/videos` renderiza com dados (M2M OK)
   - `X-User-Id` forjado com M2M antigo → `401`

### Notas

- Usuários logados **não** precisam relogar — rotação M2M afeta só chamadas SSR→API.
- Se apenas `M2M` vazar (sem `DELEGATION_JWT_SECRET`), risco reduzido — atacante não forja identidade.
- SSR comprometido (RCE): rotação isolada não basta — tratar como incidente de host.

---

<div align="center">

Feito com curiosidade, algumas noites de código e muito amor por tecnologia. ☕

**Bem-vindo ao Play+.**

</div>
