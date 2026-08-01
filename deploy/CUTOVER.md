# Syncpedia Stage 10 — production cutover runbook

**Domains**

| Host | Role |
|------|------|
| `syncpedia.in` / `www.syncpedia.in` | Marketing site |
| `admin.syncpedia.in` | Admin UI (`dist/admin`) |
| `students.syncpedia.in` | Student portal (`dist/students`) |
| `api.syncpedia.in` | Express Apps API (PM2 cluster) |

This stage **changes live traffic**. Do not run the “Live cutover” section without explicit owner approval and VPS access.

## What cutover does

1. Serve Vite `dist/` from `/var/www/syncpedia/current` via origin Nginx (`127.0.0.1:8088`) with per-host roots (see `deploy/nginx/syncpedia-origin.conf`).
2. Point public hostnames at that origin (or API → `:8790`) via `deploy/nginx/host-edge.example.conf`.
3. Run PM2 `syncpedia-apps` (×4) + `syncpedia-seo` (×1).
4. Keep the previous release + `npm run api:legacy` available for rollback.
5. **Does not** delete JSON fallbacks or legacy `server/*.js` in this step.

## Pre-cutover checklist (required)

- [ ] Neon `DATABASE_URL` live and `npm run db:verify` clean on VPS
- [ ] Redis reachable (`REDIS_URL`)
- [ ] **Real** Cloudflare Turnstile keys in shared `.env` (replace always-pass test keys)
- [ ] Google OAuth JS origins include `https://admin.syncpedia.in` and `https://students.syncpedia.in`
- [ ] Razorpay keys present
- [ ] CORS includes `https://syncpedia.in`, `https://www.syncpedia.in`, `https://admin.syncpedia.in`, `https://students.syncpedia.in`, `https://api.syncpedia.in`
- [ ] Release built + activated on VPS
- [ ] `pm2 list` shows `syncpedia-apps` + `syncpedia-seo`
- [ ] `npm run cutover:preflight` (or VPS loopback smoke) passes
- [ ] Owner approval for public cutover

## Local / loopback preflight

```bash
npm run cutover:preflight
```

## Live cutover (VPS — approval + SSH required)

```bash
export SYNCPEDIA_RELEASES_DIR=/var/www/syncpedia/releases
export SYNCPEDIA_CURRENT=/var/www/syncpedia/current
export SYNCPEDIA_SHARED_ENV=/var/www/syncpedia/shared/.env
export SYNCPEDIA_ROOT=/var/www/syncpedia/current
export SYNC_NGINX_RELOAD=1

bash deploy/scripts/build-release.sh
SYNCPEDIA_RELEASE=$(cat "$SYNCPEDIA_RELEASES_DIR/latest-stamp") \
  bash deploy/scripts/activate-release.sh

# Wire host Nginx (merge carefully with other sites on the VPS):
#   include /var/www/syncpedia/current/deploy/nginx/syncpedia-origin.conf;
#   # plus server blocks from deploy/nginx/host-edge.example.conf for:
#   #   syncpedia.in www.syncpedia.in
#   #   admin.syncpedia.in
#   #   students.syncpedia.in
#   #   api.syncpedia.in

sudo nginx -t && sudo nginx -s reload

APPS_BASE=http://127.0.0.1:8790 ORIGIN_BASE=http://127.0.0.1:8088 \
  bash deploy/scripts/cutover-smoke.sh

curl -sI -H 'Host: syncpedia.in' http://127.0.0.1:8088/ | head
curl -sI -H 'Host: admin.syncpedia.in' http://127.0.0.1:8088/ | head
curl -s https://api.syncpedia.in/api/health
curl -sI https://syncpedia.in/ | head
curl -sI https://admin.syncpedia.in/ | head
```

## Monitor (first 30–60 minutes)

- `pm2 logs syncpedia-apps --lines 100`
- Nginx 502/504 on all four hostnames
- Admin Gmail on `admin.syncpedia.in`
- Student Gmail on `students.syncpedia.in`
- Razorpay + contact/job forms (Turnstile)
- Redis / Neon errors

## Rollback

```bash
bash deploy/scripts/rollback-release.sh
sudo nginx -t && sudo nginx -s reload
# optional: npm run api:legacy
```

## Explicitly NOT in Stage 10

- Deleting JSON writers / legacy `server/*.js`
- Shipping Cloudflare always-pass Turnstile keys to production
