# The public website, as a Next.js standalone server.
# Build from the repository root:  docker build -f frontend/web/Dockerfile .
#
# Nothing is read from the CMS while building: pages render on request and are cached, and a
# publish clears the cache through POST /api/revalidate.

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
    pnpm install --frozen-lockfile --filter @adstia/web...

# --- Build (the shared packages under packages/ first, then the app)
FROM deps AS build
# NEXT_PUBLIC_* values are compiled into the browser code, so they are build arguments.
ARG NEXT_PUBLIC_CARRIERS_API_URL=""
ARG NEXT_PUBLIC_IP_ADDRESS_API_KEY=""
ENV NEXT_PUBLIC_CARRIERS_API_URL=$NEXT_PUBLIC_CARRIERS_API_URL \
    NEXT_PUBLIC_IP_ADDRESS_API_KEY=$NEXT_PUBLIC_IP_ADDRESS_API_KEY
COPY . .
RUN pnpm --filter "@adstia/web..." build

# --- Run: the standalone server and its traced dependencies only.
FROM node:${NODE_VERSION} AS run
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
RUN groupadd --system --gid 1001 app && useradd --system --uid 1001 --gid app app

COPY --from=build --chown=app:app /app/frontend/web/.next/standalone ./
COPY --from=build --chown=app:app /app/frontend/web/.next/static ./frontend/web/.next/static
COPY --from=build --chown=app:app /app/frontend/web/public ./frontend/web/public

USER app
WORKDIR /app/frontend/web
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
