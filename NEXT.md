# Syncpedia Next.js app (`web/`)

Replaces the Vite HTML MPA with **Next.js App Router + TypeScript + React**.
Express (`server/`) stays the API. HTML pages are **not deleted** until each route is migrated and cut over.

## Why this stack

- **TypeScript everywhere** — safer refactors, typed API contracts
- **App Router** — server components, shared layouts, per-route code splitting
- **Standalone output** — deploy beside PM2 / Nginx like the current API
- **Same Express API** — Redis sessions, Prisma/Neon, Turnstile, rate limits stay central
- **Room to grow** — students + admin as route groups or separate Next apps later

## Local develop

```bash
# terminal 1 — existing API
npm run api:dev

# terminal 2 — Next marketing site
npm run web:dev
```

Open **http://127.0.0.1:3001/** (not :3000 — that port is often another app).

Env (optional `web/.env.local`):

```
NEXT_PUBLIC_APPS_API_URL=http://127.0.0.1:8790
APPS_API_INTERNAL_URL=http://127.0.0.1:8790
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
```

`/api/*` is rewritten to the Express apps API (see `web/next.config.ts`).

## Production deploy stack

See **`deploy/STACK.md`**: **Nginx + PM2 + Cloudflare + Let's Encrypt**.

- Nginx origin: `deploy/nginx/syncpedia-origin-next.conf`
- Host edge + SSL: `deploy/nginx/host-edge-next.example.conf`
- PM2: `ecosystem.config.cjs` → `syncpedia-web` + `syncpedia-apps` + `syncpedia-seo`

## Migration order (do not delete HTML until done)

## Migration order (do not delete HTML until done)

1. Marketing site (home, courses, about, mentors, blogs, contact, policies) — React
2. **Students** `/students/login|signup|dashboard|job-apply` — React + Gmail + Turnstile
3. **Admin** `/admin/login|dashboard` — React (leads, jobs, reels, marketing, applications)
4. Host middleware: `admin.*` / `students.*` rewrite into those paths
5. Retire Vite `*.html` + `dist/` when VPS points at Next standalone
6. Keep Express API on `api.syncpedia.in`

### Local portal URLs

- Marketing: http://127.0.0.1:3001/
- Students: http://127.0.0.1:3001/students/login
- Admin: http://127.0.0.1:3001/admin/login

## VPS cutover (later)

1. `cd web && npm ci && npm run build` → `.next/standalone`
2. PM2 app `syncpedia-web` running standalone server
3. Nginx `www` / apex proxy to Next; leave `api` on Express
4. Smoke HTTPS + `/api/health`
5. Keep legacy `dist/` release for one rollback window

## Security / concurrency notes

- Never put secrets in `NEXT_PUBLIC_*`
- Customer-safe errors only in UI (`api.ts` already maps failures)
- Scale people: more Node processes (PM2) + Redis sessions already support multi-instance API
- Next handles UI concurrency via SSR + caching; heavy work stays on Express + DB + Redis

## Scripts (repo root)

- `npm run web:dev` / `web:build` / `web:start`
