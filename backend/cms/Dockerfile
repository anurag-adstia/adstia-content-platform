# The CMS (Payload admin, studio and API), as a Next.js standalone server.
# Build from the repository root:  docker build -f backend/cms/Dockerfile .
#
# At start-up the server applies pending Payload migrations (prodMigrations) and the outbox's
# own migrations, then runs the background work (outbox delivery, scheduled publishes) unless
# BACKGROUND_JOBS=off. Uploads go to S3 when S3_BUCKET is set, else to /app/backend/cms/media
# (mount a volume there).

ARG NODE_VERSION=24-bookworm-slim

FROM node:${NODE_VERSION} AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

# --- Dependencies: only the manifests first, so code changes reuse this layer.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY backend/cms/package.json backend/cms/
COPY frontend/web/package.json frontend/web/
COPY packages/blocks/package.json packages/blocks/
COPY packages/config/package.json packages/config/
COPY packages/ops/package.json packages/ops/
COPY packages/sdk/package.json packages/sdk/
COPY packages/types/package.json packages/types/
COPY packages/ui/package.json packages/ui/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter @adstia/cms...

# --- Build (the shared packages under packages/ first, then the app)
FROM deps AS build
COPY . .
# The config is read while building; these placeholders are never used to connect and do not
# reach the final image. Real values come from the environment at run time.
RUN DATABASE_URL=postgres://build:build@127.0.0.1:5432/build \
    PAYLOAD_SECRET=build-only-placeholder-secret-0123456789 \
    pnpm --filter "@adstia/cms..." build

# --- Run: the standalone server and its traced dependencies only.
FROM node:${NODE_VERSION} AS run
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3001
WORKDIR /app
RUN groupadd --system --gid 1001 app && useradd --system --uid 1001 --gid app app

COPY --from=build --chown=app:app /app/backend/cms/.next/standalone ./
COPY --from=build --chown=app:app /app/backend/cms/.next/static ./backend/cms/.next/static

# Local uploads (when S3 is not set): a volume keeps them across deploys.
RUN mkdir -p backend/cms/media backend/cms/ai-documents && chown -R app:app backend/cms
VOLUME ["/app/backend/cms/media", "/app/backend/cms/ai-documents"]

USER app
WORKDIR /app/backend/cms
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
