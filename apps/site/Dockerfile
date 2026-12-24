# The Loopi website, for Railway or any container host. Build from the
# repository root: docker build -f apps/site/Dockerfile .
# The build downloads the fonts from Google; visitors get them from the site.

FROM node:24.13.1-slim AS build
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/site/package.json apps/site/
RUN pnpm install --frozen-lockfile --filter @loopi/site...
COPY apps/site apps/site
RUN pnpm --filter @loopi/site build

FROM node:24.13.1-slim
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
WORKDIR /app
# "standalone" holds the server and only the packages it uses (next.config.ts).
COPY --from=build --chown=node:node /repo/apps/site/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/site/.next/static apps/site/.next/static
USER node
# Railway gives the port in PORT; elsewhere it defaults to 8080.
CMD ["sh", "-c", "PORT=${PORT:-8080} exec node apps/site/server.js"]
