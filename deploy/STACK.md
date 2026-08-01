# Syncpedia production stack (deploy layer)

The diagram you shared mixes **app frameworks** with **hosting**. For Syncpedia we use:

## Application (this repo)

| Layer | Syncpedia choice |
|-------|------------------|
| Frontend | **Next.js 16 + React 19 + TypeScript** (same Syncpedia design CSS) |
| Backend | **Express 5 + TypeScript** (`server/src`) — not NestJS |
| DB | **PostgreSQL (Neon) + Prisma** |
| Cache / sessions | **Redis** |
| Auth | **Google OAuth** + cookies / host-isolated portals (`www` / `students` / `admin`) |
| Payments | **Razorpay** |
| Bot protection | **Cloudflare Turnstile** |

> NestJS / Turborepo / BullMQ / Tailwind / Radix in that image belong to other products (e.g. Jarvis). Syncpedia keeps Express + Next and the existing visual design.

## Deploy (exactly what you asked for)

| Tool | Role |
|------|------|
| **Cloudflare** | DNS, CDN, WAF, Turnstile; SSL to visitors (orange-cloud) |
| **Let's Encrypt** | Origin TLS certs on the VPS (when Cloudflare is Full/Strict), or Cloudflare Origin CA |
| **Nginx** | Reverse proxy: public hosts → Next (`:3002`) / Apps API (`:8790`) / SEO (`:8787`) |
| **PM2** | Process manager: `syncpedia-web`, `syncpedia-apps`, `syncpedia-seo` |

```
Internet
   ↓
Cloudflare (HTTPS + CDN + Turnstile)
   ↓
VPS Nginx (:80/:443 or Docker edge → :8088)
   ├─ syncpedia.in / www / admin / students  →  PM2 Next  :3002
   └─ api.syncpedia.in                       →  PM2 Express :8790
```

## Config files

- `ecosystem.config.cjs` — PM2 apps (web + apps + seo)
- `deploy/nginx/syncpedia-origin-next.conf` — origin proxies to Next
- `deploy/nginx/host-edge.example.conf` — public vhosts + optional Let's Encrypt
- `deploy/scripts/build-release.sh` — builds Vite legacy + Next standalone

## Local (not Nginx)

```bash
# Terminal 1
npm run api:dev

# Terminal 2
npm run web:dev
```

Open **http://127.0.0.1:3001/** (port 3000 is often another app on your Mac).
