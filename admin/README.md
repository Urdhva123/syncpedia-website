# Syncpedia Admin (admin.syncpedia.in)

Point **https://admin.syncpedia.in** at the Vite `dist/` tree with admin HTML mapped to `/`
(see `deploy/nginx/syncpedia-origin.conf`). Shared `/css`, `/js`, and `/assets` stay on the site root.

## Auth

Gmail only (authorized `ADMIN_EMAIL` in `.env`). No password/OTP.

## Run API

```bash
npm run api
```

## Panels

- **Leads** — signups, logins, job applies, contact, WhatsApp, call, Troy
- **Jobs** — post / activate / delete openings
- **Reels** — Instagram reel cards
- **Marketing** — top / low-traffic pages
- **Job applications** — pin-to-pin forms + status
