# Community app (app.syncpedia.in)

Source of truth: **https://github.com/xolo14/syncpedia-website** → folder `community/`.

Do not use `apex-learning-v2` for new work.

```bash
# from monorepo root
npm run community:dev
npm run community:build
```

VPS runtime: `/var/www/syncpedia-community` (synced from this folder; `.env` stays on the server).
Monorepo checkout on VPS: `/var/www/syncpedia-website`.
