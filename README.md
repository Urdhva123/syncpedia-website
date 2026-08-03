# Syncpedia website

Responsive Syncpedia marketing site, student portal, admin UI, and the **community app** (`app.syncpedia.in`) — all in this monorepo.

## Packages

| Path | Role |
|------|------|
| `web/` | Marketing site (Next) |
| `server/` | Apps + SEO API |
| `admin/` | Admin portal assets |
| `community/` | Community app — https://app.syncpedia.in |

## Develop

```bash
npm install
npm run web:dev          # marketing site
npm run community:dev    # community app (TanStack Start)
npm run api:dev          # Apps + SEO API
```

## Build & preview

```bash
npm run build
npm run preview
```

Production output is written to `dist/` (hashed CSS; `js/`, `assets/`, and `data/` keep stable public URLs).

## APIs (Express + TypeScript)

```bash
npm run api        # Apps (:8790) + SEO (:8787) — Stage 4 server
npm run api:dev    # same with file watch
npm run api:typecheck
```

`npm run apps:api` / `npm run seo:api` also start the Stage 4 server. Rollback to the legacy Node HTTP servers with `npm run api:legacy` / `npm run seo:api:legacy`.

## Database (Stage 5 — Prisma / Neon Postgres)

```bash
npm run db:import-json  # one-shot JSON → Postgres import
npm run db:verify       # schema checksum drift check
npm run db:generate     # prisma generate
npm run db:push         # apply schema (use carefully)
```

With `DATABASE_URL` set, the API uses Postgres. JSON under `data/private/` remains a fallback if the URL is missing.

## Redis (Stage 6)

```bash
# local
redis-server --daemonize yes   # or: brew services start redis
# .env
REDIS_URL=redis://127.0.0.1:6379
```

Admin sessions, rate limits, and jobs/reels/marketing caches use Redis when reachable.

## Visual regression

```bash
npm run visual:self-check
VISUAL_BASE_URL=http://127.0.0.1:4173 VISUAL_STAGE=candidate npm run visual:capture
VISUAL_STAGE=candidate npm run visual:diff
```

## Deploy

Staging packaging is documented in [`deploy/README.md`](deploy/README.md) (Stage 9). Public cutover is Stage 10 and needs approval.

```bash
npm run deploy:build                 # → artifacts/releases/<stamp>/
SYNCPEDIA_RELEASE=<stamp> npm run deploy:activate
npm run deploy:rollback              # previous symlink
```

On the VPS, PM2 runs `ecosystem.config.cjs` (Apps cluster ×4 + SEO ×1). Origin Nginx listens on `127.0.0.1:8088` only — never `:80`/`:443`.

```bash
# VPS example
export SYNCPEDIA_RELEASES_DIR=/var/www/syncpedia/releases
export SYNCPEDIA_CURRENT=/var/www/syncpedia/current
export SYNCPEDIA_SHARED_ENV=/var/www/syncpedia/shared/.env
```

Preflight before any public cutover:

```bash
npm run cutover:preflight
```

Live cutover steps and rollback: [`deploy/CUTOVER.md`](deploy/CUTOVER.md) (**owner approval required**).

Quick static sync (legacy, no PM2):

```bash
npm run build
rsync -av --delete dist/ user@your-server:/var/www/syncpedia/
```
