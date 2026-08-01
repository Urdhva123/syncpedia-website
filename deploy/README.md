# Syncpedia deploy (Stage 9)

Public hostnames (Cloudflare → host Nginx → this origin):

| Hostname | Origin mapping |
|----------|----------------|
| `syncpedia.in` / `www.syncpedia.in` | `dist/` |
| `admin.syncpedia.in` | `dist/admin/*` + shared `/css` `/js` `/assets` |
| `students.syncpedia.in` | `dist/students/*` + shared assets |
| `api.syncpedia.in` | Prefer direct → `127.0.0.1:8790` (`host-edge.example.conf`) |

Google Sign-In (GIS origins / no NextAuth callbacks): see [GOOGLE-AUTH.md](./GOOGLE-AUTH.md).

## Safety rules

- Do **not** bind Syncpedia services to `:80` or `:443`.
- Origin Nginx listens on `127.0.0.1:8088` only (`deploy/nginx/syncpedia-origin.conf`).
- PM2 Apps API listens on `127.0.0.1:8790` (cluster ×4); SEO on `127.0.0.1:8787` (fork ×1).
- Keep other sites on the VPS unchanged.
- Cutover (pointing public host Nginx at this origin) is **Stage 10** and needs explicit approval.

## Layout on VPS

```text
/var/www/syncpedia/
  shared/.env              # secrets (not in git)
  releases/<stamp>/        # immutable build output
  current -> releases/...  # atomic symlink
```

Local dry-run uses `artifacts/releases/` and `artifacts/current/`.

## Build a release

```bash
bash deploy/scripts/build-release.sh
# → artifacts/releases/<stamp>/
```

## Activate

```bash
# Local / staging dry-run
SYNCPEDIA_RELEASE=<stamp> bash deploy/scripts/activate-release.sh

# VPS
export SYNCPEDIA_RELEASES_DIR=/var/www/syncpedia/releases
export SYNCPEDIA_CURRENT=/var/www/syncpedia/current
export SYNCPEDIA_SHARED_ENV=/var/www/syncpedia/shared/.env
export SYNC_NGINX_RELOAD=1   # only after the include is wired
SYNCPEDIA_RELEASE=<stamp> bash deploy/scripts/activate-release.sh
```

## Rollback

```bash
bash deploy/scripts/rollback-release.sh
# or: bash deploy/scripts/rollback-release.sh /var/www/syncpedia/releases/<older-stamp>
```

## PM2

```bash
cd /var/www/syncpedia/current
export SYNCPEDIA_ROOT=$PWD
pm2 start ecosystem.config.cjs --env production
pm2 reload ecosystem.config.cjs --env production --update-env
pm2 logs syncpedia-apps
```

`SYNCPEDIA_API_ROLE` splits listeners so cluster workers do not fight over ports:

| App | Role | Instances | Port |
|-----|------|-----------|------|
| `syncpedia-apps` | `apps` | 4 (cluster) | 8790 |
| `syncpedia-seo` | `seo` | 1 (fork) | 8787 |

Local `npm run api` still starts **both** (`SYNCPEDIA_API_ROLE=all`, default).

## Nginx include

On the host (once approved for Stage 10):

```nginx
include /var/www/syncpedia/current/deploy/nginx/syncpedia-origin.conf;
# host server_name blocks proxy_pass http://127.0.0.1:8088;  (or serve directly)
```

Then:

```bash
nginx -t && nginx -s reload
curl -s http://127.0.0.1:8088/healthz
curl -s http://127.0.0.1:8790/api/health
```

Brotli directives are commented until `nginx -V` shows the brotli module.

## Pre-activation checklist

1. `npm run build` + `npm run api:typecheck` (done by `build-release.sh`)
2. `curl http://127.0.0.1:8790/api/health`
3. `npm run cutover:smoke` (jobs, leads pageview, auth-config, turnstile config)
4. Optional: `VISUAL_BASE_URL=http://127.0.0.1:8088 VISUAL_STAGE=stage10 npm run visual:capture`
5. Keep previous release directory until the rollback window closes

## Stage 10 cutover

See [`CUTOVER.md`](CUTOVER.md). Public host Nginx / Cloudflare changes require explicit owner approval.
