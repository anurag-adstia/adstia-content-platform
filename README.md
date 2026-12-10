# Adstia Content Platform

Multi-site content platform: a Payload CMS backend and a Next.js frontend, in one repo.
Architecture and build plan: [docs/architecture/design.md](docs/architecture/design.md).

| Folder         | What                                                   | Local URL                              |
| -------------- | ------------------------------------------------------ | -------------------------------------- |
| `backend/cms`  | Payload CMS: admin, studio (visual editor), REST API   | http://localhost:3001/admin            |
| `backend/cms`  | background loop: outbox delivery, scheduled publish    | runs inside the CMS (`src/background`) |
| `frontend/web` | Next.js public sites                                   | http://localhost:3000                  |
| `packages/*`   | Shared `blocks`, `ui`, `sdk`, `types`, `ops`, `config` | —                                      |

`frontend/` and `backend/` never import each other; they talk over HTTP through `@adstia/sdk`.
`pnpm boundaries` enforces this.

## Requirements

- Node 26 (`.nvmrc`), pnpm 12, Docker

## First run

```bash
pnpm install
pnpm infra:up                      # Postgres :5434, Redis :6380

# Env files: copy the examples.
sed "s/^PAYLOAD_SECRET=.*/PAYLOAD_SECRET=$(openssl rand -hex 32)/" backend/cms/.env.example > backend/cms/.env
cp frontend/web/.env.example frontend/web/.env
# cms and web share REVALIDATE_SECRET (cache revalidation) and PREVIEW_SECRET (the studio's live
# preview). Without the first, pages refresh only after CMS_CACHE_SECONDS; without the last, no
# studio preview.
reval=$(openssl rand -hex 32); preview=$(openssl rand -hex 32)
for f in frontend/web/.env backend/cms/.env; do
  sed -i.bak -e "s/^REVALIDATE_SECRET=.*/REVALIDATE_SECRET=$reval/" \
    -e "s/^PREVIEW_SECRET=.*/PREVIEW_SECRET=$preview/" "$f" && rm "$f.bak"
done

pnpm migrate                       # the "ops" schema (outbox), then the "payload" schema
pnpm --filter @adstia/cms seed     # the affordableplans site, served on localhost
pnpm --filter @adstia/cms seed:demo  # demo pages, then open http://affordableplans.localhost:3000
pnpm dev                           # cms (with its background loop), web + package watchers
```

Then open http://localhost:3001/admin to create the first user; it becomes the super-admin.
Give other users a role per site (site admin, editor, reviewer) under Admin → Users.
Editors work in the studio, http://localhost:3001/admin/studio (first link in the admin's sidebar):
opening a page anywhere in the admin opens it there, with a live preview from the web app on
:3000; "Edit as form" switches to Payload's form.
Health checks: `:3001/health`, `:3000/api/health`.

The CMS delivers published changes to the web itself (`backend/cms/src/background`), so it must
run as an always-on server (not serverless). Several CMS instances are fine: Postgres locks keep
them from delivering an event or running a scheduled publish twice.

## Everyday commands

| Command                                                                                                                                   | Does                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `pnpm check`                                                                                                                              | lint, typecheck, test, build everything + boundary check                                                      |
| `pnpm --filter @adstia/cms migrate:create`                                                                                                | new Payload migration after a schema change                                                                   |
| `pnpm --filter @adstia/cms generate:types`                                                                                                | regenerate `payload-types.ts`                                                                                 |
| `pnpm --filter @adstia/cms test:integration`                                                                                              | CMS tests (incl. outbox) on database `adstia_platform_test`, reset each run                                   |
| `pnpm migrate`                                                                                                                            | apply the `ops` (Drizzle) and `payload` migrations                                                            |
| `pnpm --filter @adstia/ops db:generate`                                                                                                   | new `ops` migration after changing `packages/ops/src/schema.ts`                                               |
| `pnpm --filter @adstia/cms outbox:retry`                                                                                                  | requeue outbox rows that failed 10 deliveries (the CMS logs them)                                             |
| `pnpm --filter @adstia/cms seed`                                                                                                          | create/update the local affordableplans site                                                                  |
| `pnpm --filter @adstia/cms seed:demo`                                                                                                     | demo homepage, article, author, legal page and navigation                                                     |
| `pnpm --filter @adstia/cms migrate:legacy extract`                                                                                        | download the live Storyblok content (needs `STORYBLOK_CONTENT_TOKEN`)                                         |
| `pnpm --filter @adstia/cms migrate:legacy dry-run`                                                                                        | transform it without writing; report in `backend/cms/.migration/report.md`                                    |
| `pnpm --filter @adstia/cms migrate:legacy load`                                                                                           | write it into the site (re-runnable; see design §11)                                                          |
| `pnpm --filter @adstia/web parity --old=https://affordableplans.net --new=<url> --paths-file=../../backend/cms/src/legacy/redirects.json` | compare the new site with the live one; report in `frontend/web/.parity/report.md`. Run the web with `TZ=UTC` |
| `pnpm infra:down`                                                                                                                         | stop Postgres and Redis (data is kept)                                                                        |

## Git workflow

Branch from `main` as `feature/…`, `fix/…`, `chore/…` or `refactor/…`, and open a pull request. Never push to `main`.
