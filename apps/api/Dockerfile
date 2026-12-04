# Imagem da api. Contexto de build = RAIZ do monorepo (o workspace pnpm precisa dos manifestos):
#   docker build -f apps/api/Dockerfile --target runtime -t playplus-api .
#   docker build -f apps/api/Dockerfile --target migrate -t playplus-migrate .
# Alvos: `migrate` (one-shot: dump do banco + migrations) e `runtime` (a api; o padrão).

FROM node:24-alpine AS base
WORKDIR /repo
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/

# Workspace com devDependencies (o tsc precisa delas). Sem scripts: o `prepare` da raiz mexe em git.
FROM base AS build
RUN pnpm install --frozen-lockfile --ignore-scripts --filter @playplus/api...
COPY tsconfig.base.json ./
COPY packages/shared/ packages/shared/
COPY apps/api/ apps/api/
RUN pnpm --filter @playplus/shared run build && pnpm --filter @playplus/api run build
# Só dependências de produção, com o @playplus/shared (já compilado) copiado para dentro.
RUN pnpm --filter @playplus/api deploy --prod --ignore-scripts /out \
 && cp -r apps/api/dist /out/dist \
 && cp -r apps/api/drizzle /out/drizzle

FROM node:24-alpine AS producao
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out ./

# One-shot do deploy: dump do banco (se houver dado) e as migrations. Sai com o código delas.
FROM producao AS migrate
# O cliente do MESMO major do Postgres de produção (16): pg_dump recusa servidor mais novo.
RUN apk add --no-cache postgresql16-client
COPY --chmod=755 apps/api/docker/migrate.sh /usr/local/bin/migrate.sh
USER node
CMD ["migrate.sh"]

FROM producao AS runtime
ENV API_HOST=0.0.0.0 API_PORT=3000
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health >/dev/null || exit 1
CMD ["node", "dist/server.js"]
