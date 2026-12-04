# Imagem do worker de transcodificação (BullMQ + FFmpeg). Contexto de build = RAIZ do monorepo:
#   docker build -f packages/worker/Dockerfile -t playplus-worker .

FROM node:24-alpine AS base
WORKDIR /repo
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages/worker/package.json packages/worker/
COPY packages/shared/package.json packages/shared/

FROM base AS build
RUN pnpm install --frozen-lockfile --ignore-scripts --filter @playplus/worker...
COPY tsconfig.base.json ./
COPY packages/shared/ packages/shared/
COPY packages/worker/ packages/worker/
RUN pnpm --filter @playplus/shared run build && pnpm --filter @playplus/worker run build
RUN pnpm --filter @playplus/worker deploy --prod --ignore-scripts /out \
 && cp -r packages/worker/dist /out/dist

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
# O FFmpeg do Alpine (8.x): o worker confere o binário na subida e recusa subir sem ele.
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
CMD ["node", "dist/index.js"]
