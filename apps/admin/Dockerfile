# Imagem do admin (Nuxt em SSR: o artefato é um servidor Node, não HTML estático). Contexto de
# build = RAIZ do monorepo (o Nuxt importa o código de packages/shared):
#   docker build -f apps/admin/Dockerfile -t playplus-admin .
# Segredos e URLs do SSR NÃO entram na imagem: são lidos na subida (process.env).

FROM node:24-alpine AS base
WORKDIR /repo
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/admin/package.json apps/admin/
COPY packages/shared/package.json packages/shared/

# Workspace com devDependencies (o build do Nuxt precisa delas). Sem scripts: o postinstall
# (nuxt prepare) roda dentro do build, quando o fonte já está copiado.
FROM base AS build
RUN pnpm install --frozen-lockfile --ignore-scripts --filter @playplus/admin...
COPY tsconfig.base.json ./
COPY packages/shared/ packages/shared/
COPY apps/admin/ apps/admin/
# A CSP do admin (security-headers.ts) fixa as origens de connect-src NO BUILD: estas três URLs
# entram na imagem. São endereços públicos, não segredo — vêm das variables do GitHub.
ARG NUXT_PUBLIC_API_URL
ARG NUXT_PUBLIC_WS_URL
ARG STORAGE_ENDPOINT
ENV NUXT_PUBLIC_API_URL=$NUXT_PUBLIC_API_URL NUXT_PUBLIC_WS_URL=$NUXT_PUBLIC_WS_URL STORAGE_ENDPOINT=$STORAGE_ENDPOINT
# Sourcemaps vão para o Sentry só quando o build recebe o token (secret do BuildKit, fora da imagem).
# O Sentry é self-hosted: URL, organização e projeto chegam como build args.
ARG SENTRY_URL
ARG SENTRY_ORG
ARG SENTRY_PROJECT_ADMIN
ENV SENTRY_URL=$SENTRY_URL SENTRY_ORG=$SENTRY_ORG SENTRY_PROJECT_ADMIN=$SENTRY_PROJECT_ADMIN
RUN --mount=type=secret,id=sentry_auth_token,required=false \
    SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_auth_token 2>/dev/null || true)" \
    pnpm --filter @playplus/admin build

# Só o .output: o Nitro empacota as dependências de runtime dentro dele.
FROM node:24-alpine AS runtime
ENV NODE_ENV=production NITRO_PORT=3002 NITRO_HOST=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/admin/.output ./.output
USER node
EXPOSE 3002
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3002/login >/dev/null || exit 1
CMD ["node", ".output/server/index.mjs"]
