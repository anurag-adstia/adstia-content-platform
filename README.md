# Adstia Content Platform

Multi-site content platform: Payload CMS + NestJS backend and a Next.js frontend, in one repo.
Architecture and build plan: [docs/architecture/design.md](docs/architecture/design.md).

| Folder         | What                                                   | Local URL                                  |
| -------------- | ------------------------------------------------------ | ------------------------------------------ |
| `backend/cms`  | Payload CMS: admin, studio (visual editor), REST API   | http://localhost:3001/admin                |
| `backend/api`  | NestJS HTTP API (AI, workflow, integrations)           | http://localhost:4000 (OpenAPI at `/docs`) |
| `backend/api`  | NestJS worker (BullMQ jobs), `src/main.worker.ts`      | no port                                    |
| `frontend/web` | Next.js public sites                                   | http://localhost:3000                      |
| `packages/*`   | Shared `blocks`, `ui`, `sdk`, `types`, `ops`, `config` | —                                          |

`frontend/` and `backend/` never import each other; they talk over HTTP through `@adstia/sdk`.
`pnpm boundaries` enforces this.

## Requirements

- Node 26 (`.nvmrc`), pnpm 12, Docker

## First run

```bash
pnpm install
pnpm infra:up                      # Postgres :5434, Redis :6380

# Env files: copy the examples. cms and api must share the same PAYLOAD_SECRET.
secret=$(openssl rand -hex 32)
sed "s/^PAYLOAD_SECRET=.*/PAYLOAD_SECRET=$secret/" backend/cms/.env.example > backend/cms/.env
sed "s/^PAYLOAD_SECRET=.*/PAYLOAD_SECRET=$secret/" backend/api/.env.example > backend/api/.env
cp frontend/web/.env.example frontend/web/.env
# api and web share REVALIDATE_SECRET (cache revalidation); api and cms share JOBS_RUN_SECRET
# (scheduled publish); cms and web share PREVIEW_SECRET (the studio's live preview). Without the
# first two, pages refresh only after CMS_CACHE_SECONDS; without the last, no studio preview.
reval=$(openssl rand -hex 32); jobs=$(openssl rand -hex 32); preview=$(openssl rand -hex 32)
for f in frontend/web/.env backend/api/.env backend/cms/.env; do
  sed -i.bak -e "s/^REVALIDATE_SECRET=.*/REVALIDATE_SECRET=$reval/" \
    -e "s/^JOBS_RUN_SECRET=.*/JOBS_RUN_SECRET=$jobs/" \
    -e "s/^PREVIEW_SECRET=.*/PREVIEW_SECRET=$preview/" "$f" && rm "$f.bak"
done

pnpm migrate                       # the "ops" schema (api), then the "payload" schema (cms)
pnpm --filter @adstia/cms seed     # the affordableplans site, served on localhost
pnpm --filter @adstia/cms seed:demo  # demo pages, then open http://affordableplans.localhost:3000
pnpm dev                           # cms, api, worker, web + package watchers
```

Then open http://localhost:3001/admin to create the first user; it becomes the super-admin.
Give other users a role per site (site admin, editor, reviewer) under Admin → Users.
Editors work in the studio, http://localhost:3001/admin/studio (first link in the admin's sidebar):
opening a page anywhere in the admin opens it there, with a live preview from the web app on
:3000; "Edit as form" switches to Payload's form.
Health checks: `:3001/health`, `:4000/health`, `:3000/api/health`.

## Everyday commands

| Command                                                                                                                                   | Does                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `pnpm check`                                                                                                                              | lint, typecheck, test, build everything + boundary check                                                      |
| `pnpm --filter @adstia/cms migrate:create`                                                                                                | new Payload migration after a schema change                                                                   |
| `pnpm --filter @adstia/cms generate:types`                                                                                                | regenerate `payload-types.ts`                                                                                 |
| `pnpm --filter @adstia/cms test:integration`                                                                                              | CMS tests against Postgres (database `adstia_platform_test`, reset each run)                                  |
| `pnpm --filter @adstia/api test`                                                                                                          | API tests; the outbox ones use database `adstia_api_test`, reset each run                                     |
| `pnpm migrate`                                                                                                                            | apply the `ops` (Drizzle) and `payload` migrations                                                            |
| `pnpm --filter @adstia/ops db:generate`                                                                                                   | new `ops` migration after changing `packages/ops/src/schema.ts`                                               |
| `pnpm --filter @adstia/api outbox:retry`                                                                                                  | requeue outbox rows that failed 10 deliveries (the worker logs them)                                          |
| `pnpm --filter @adstia/cms seed`                                                                                                          | create/update the local affordableplans site                                                                  |
| `pnpm --filter @adstia/cms seed:demo`                                                                                                     | demo homepage, article, author, legal page and navigation                                                     |
| `pnpm --filter @adstia/cms migrate:legacy extract`                                                                                        | download the live Storyblok content (needs `STORYBLOK_CONTENT_TOKEN`)                                         |
| `pnpm --filter @adstia/cms migrate:legacy dry-run`                                                                                        | transform it without writing; report in `backend/cms/.migration/report.md`                                    |
| `pnpm --filter @adstia/cms migrate:legacy load`                                                                                           | write it into the site (re-runnable; see design §11)                                                          |
| `pnpm --filter @adstia/web parity --old=https://affordableplans.net --new=<url> --paths-file=../../backend/cms/src/legacy/redirects.json` | compare the new site with the live one; report in `frontend/web/.parity/report.md`. Run the web with `TZ=UTC` |
| `pnpm infra:down`                                                                                                                         | stop Postgres and Redis (data is kept)                                                                        |

## Git workflow

Branch from `main` as `feature/…`, `fix/…`, `chore/…` or `refactor/…`, and open a pull request. Never push to `main`.
