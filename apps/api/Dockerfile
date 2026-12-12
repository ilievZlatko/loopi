# The Loopi API, for Railway or any container host. Build from the
# repository root: docker build -f apps/api/Dockerfile .
# Migrations run when the API starts.

FROM node:24.13.1-slim AS build
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter @loopi/api...
COPY apps/api apps/api
RUN pnpm --filter @loopi/api build \
  && pnpm --filter @loopi/api deploy --prod --legacy /out \
  && cp -r apps/api/dist apps/api/drizzle /out/

FROM node:24.13.1-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
# Railway gives the port in PORT; elsewhere it defaults to 8080.
CMD ["sh", "-c", "LOOPI_HTTP_ADDR=${LOOPI_HTTP_ADDR:-0.0.0.0:${PORT:-8080}} exec node dist/main.js"]
