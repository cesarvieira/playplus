# Imagem do web (Nuxt em SSR: o artefato é um servidor Node, não HTML estático). Contexto de
# build = RAIZ do monorepo (o Nuxt importa o código de packages/shared):
#   docker build -f apps/web/Dockerfile -t playplus-web .
# Segredos e URLs do SSR NÃO entram na imagem: são lidos na subida (process.env).

FROM node:24-alpine AS base
WORKDIR /repo
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/

# Workspace com devDependencies (o build do Nuxt precisa delas). Sem scripts: o postinstall
# (nuxt prepare) roda dentro do build, quando o fonte já está copiado.
FROM base AS build
RUN pnpm install --frozen-lockfile --ignore-scripts --filter @playplus/web...
COPY tsconfig.base.json ./
COPY packages/shared/ packages/shared/
COPY apps/web/ apps/web/
# Sourcemaps vão para o Sentry só quando o build recebe o token (secret do BuildKit, fora da imagem).
# O Sentry é self-hosted: URL, organização e projeto chegam como build args.
ARG SENTRY_URL
ARG SENTRY_ORG
ARG SENTRY_PROJECT_WEB
ENV SENTRY_URL=$SENTRY_URL SENTRY_ORG=$SENTRY_ORG SENTRY_PROJECT_WEB=$SENTRY_PROJECT_WEB
RUN --mount=type=secret,id=sentry_auth_token,required=false \
    SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_auth_token 2>/dev/null || true)" \
    pnpm --filter @playplus/web build

# Só o .output: o Nitro empacota as dependências de runtime dentro dele.
FROM node:24-alpine AS runtime
ENV NODE_ENV=production NITRO_PORT=3001 NITRO_HOST=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/web/.output ./.output
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3001/login >/dev/null || exit 1
CMD ["node", ".output/server/index.mjs"]
