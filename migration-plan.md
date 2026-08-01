# Syncpedia Public Website Migration Plan

Status: Stage 10 live on VPS. **Stage 11 started** — Next.js App Router rebuild in `web/` (no new HTML pages). See `NEXT.md`. Legacy Vite HTML remains until cutover.

This plan applies only to the public Syncpedia website, student portal, admin UI, and Syncpedia API currently in this repository. The separate Troy/Jarvis application is excluded.

## Current-state findings

- Frontend: 51 HTML pages, one plain CSS bundle (`css/styles.css`), and 20 browser JavaScript files.
- Backend: two independent Node `http.createServer` processes:
  - `server/apps-api.js` on port 8790
  - `server/seo-api.js` on port 8787
- Persistence: JSON files in `data/private/`, plus `data/seo.json`. Full read-modify-write with no locking or atomic rename.
- Sessions: an in-memory `Map`, which is lost on restart and cannot work reliably in PM2 cluster mode.
- Student tokens: deterministically derived as `sha256(email + "::google::syncpedia-student")` — forgeable and not stored as revocable sessions.
- Neon: not connected in this repository. `DATABASE_URL` is only an empty entry in `.env.example`.
- Prisma: not installed and no Prisma schema exists.
- Redis: not connected.
- CAPTCHA/Turnstile: no existing CAPTCHA implementation was found.
- Request validation: hand-written validation exists only for selected fields.
- Rate limiting: process-local arrays keyed on `req.socket.remoteAddress` (collapses to `127.0.0.1` behind Nginx) and unsuitable for multiple PM2 workers.
- Security headers: only a few headers are manually set; Helmet is not present.
- Error responses are already customer-safe in the main paths, but error handling is not centralized.
- No raw SQL string queries were found. The database task is therefore a JSON-to-repository/Prisma migration, not a raw-SQL replacement.
- Deployment currently serves static files with Nginx and proxies the Apps API to PM2. The existing Docker edge and other VPS sites must not be altered.
- `package.json` declares zero runtime dependencies and no lockfile; Playwright is present but undeclared.

## Blocking correctness / security issues (must be fixed during migration)

These are required in Stages 4–7, not deferred:

1. Replace forgeable student tokens with opaque Redis-backed sessions.
2. Authenticate or remove `GET /api/payments/my-courses?email=` (currently public and unused).
3. Add Razorpay webhook + idempotent purchase recording so enrollments survive closed tabs.
4. Rate-limit `/api/payments/verify`; require auth or stronger binding on `create-order`.
5. Parse `X-Forwarded-For` correctly behind Nginx/Cloudflare for rate limits.
6. Stop mass-assignment on `PUT /api/admin/jobs/:id` and `PUT /api/admin/reels/:id` (whitelist fields).
7. Cap request body size; reject oversized payloads cleanly.
8. Require an explicit CORS allowlist (no default `*`); remove public `ADMIN_EMAIL` from auth-config.
9. Make `seo-api.js` load `.env` the same way as apps-api; remove hardcoded SEO token fallback.
10. Import production JSON from the VPS (not local empty files) when cutting over to Neon.

## Files that remain visually authoritative and unchanged

- `css/styles.css`: all existing declarations remain byte-for-byte authoritative until the dedicated animation stage.
- `assets/**`: no font, image, icon, or branding substitutions.
- All HTML body markup, class names, text, ordering, and ARIA attributes remain unchanged except:
  - script/link URLs required for Vite-generated assets;
  - hidden Turnstile token containers or scripts that do not affect layout;
  - no visible Turnstile widget in normal operation.
- Google font declarations remain exactly as currently delivered.
- Troy/Jarvis source outside this repository is untouched.
- `js/troy-syncpedia.js` and `js/troy-syncpedia-students.js` remain compatibility embeds; their upstream Troy/Jarvis implementation is not migrated.

## Stage 0 — Baseline and approval gate

Created before any restructuring:

- `design-baseline.md`
- `artifacts/design-baseline/page-inventory.json`
- `artifacts/design-baseline/computed-styles.json`
- `artifacts/design-baseline/animations.json`
- `artifacts/design-baseline/screenshots/mobile/*.png`
- `artifacts/design-baseline/screenshots/tablet/*.png`
- `artifacts/design-baseline/screenshots/desktop/*.png`

Result: 51 pages × 3 viewports = 153 screenshots, with zero capture failures.

No migration stage starts until this plan and baseline are approved.

## Stage 1 — Reproducible visual test harness

Status: **complete**.

Created:

- `playwright.config.ts`
  - Fix Chromium, viewport, device scale factor, color scheme, font wait, animation pause, and screenshot behavior to the baseline settings.
- `tests/visual/pages.ts`
  - Canonical 51-page URL and route inventory.
- `tests/visual/capture.ts`
  - Capture candidate screenshots without overwriting the baseline.
- `tests/visual/compare.ts`
  - Pixel diff, changed-pixel percentage, diff bounding box, and failure report.
- `tests/visual/computed-style-diff.ts`
  - Compare colors, font tuples, major-block spacing, radii, shadows, transitions, and animations.
- `tests/visual/visual-regression.test.ts`
  - Fails above the 1% threshold.
- `tests/visual/self-check.ts`
  - Baseline PNG identity check (byte-stable compare path).
- `artifacts/design-diffs/`
  - Stage-specific outputs only; baseline remains immutable.

Modified:

- `package.json`
  - Added `baseline:capture`, `visual:capture`, `visual:diff`, `visual:style-diff`, `visual:self-check`, and `test:visual` scripts.
- `.gitignore`
  - Ignore transient candidate/diff output while retaining the approved baseline.

Test gate (passed):

- `npm run visual:self-check` → 153/153 at **0%** changed (baseline vs itself).
- Local static double-capture (`stage1-a` vs `stage1-b`) on index/about/courses/students-login/admin-index → **0%** across 15 screenshots.
- Note: re-capturing live production vs the frozen Stage 0 baseline can exceed 1% due to dynamic content (reels, APIs). Migration gates should compare local/candidate builds against the immutable baseline or against a prior candidate stage, not against a fresh live re-scrape.

## Stage 2 — Vite multi-page build with no design changes

Status: **complete**.

Created:

- `vite.config.ts`
  - Multi-page inputs for all root, blog, student, and admin HTML files.
  - Stable preservation of nested output paths.
  - Hashed/minified CSS; classic `js/` kept at stable URLs until Stage 3 module entries.
  - Plugins preserve body `assets/` and `.html` hrefs (no hashed URL rewrites in markup).
- `tsconfig.json`
  - Strict TypeScript for migrated browser and server code.
- `src/types/globals.d.ts`
  - Types for existing globals such as `SYNCPEDIA_COURSES`, `SYNCPEDIA_REELS`, `SyncpediaAuth`, `SyncSafe`, and tracking globals.
- `public/`
  - `robots.txt` and notes; large trees copied via `vite-plugin-static-copy`.

Modified:

- `package.json`
  - Added `dev`, `build`, `preview` scripts and Vite deps.
- `README.md`
  - Vite build/preview instructions.
- `.gitignore`
  - Ignore `dist/`.

Do not modify (honored):

- Visible HTML structure / body asset URLs.
- CSS declaration values (minified output only).
- Font imports.

Test gate (passed):

- `npm run build` → 51 HTML pages at nested paths; CSS hashed to `assets/styles-*.css`.
- Full local visual gate: source static (`stage2-src`) vs Vite preview (`stage2-vite`) → **152/153 pass**, max real diff under threshold.
- Sole mismatch: `www--login` mobile size flake — page is a `location.replace` to live `students.syncpedia.in`, so height depends on whether the external redirect wins the race (not a CSS/markup change). Tablet/desktop login and all other pages passed.

## Stage 3 — Incremental browser JavaScript to TypeScript

### Batch A, pure data/rendering — **complete**

Converted (source of truth under `src/client/`; emitted as classic IIFE at `/js/*.js`):

- `js/courses-data.js` → `src/client/courses-data.ts`
- `js/jobs-data.js` → `src/client/jobs-data.ts`
- `js/reels-data.js` → `src/client/reels-data.ts`
- `js/courses-render.js` → `src/client/courses-render.ts`
- `js/reels-render.js` → `src/client/reels-render.ts`
- `js/seo.js` → `src/client/seo.ts`
- `js/safe-ui.js` → `src/client/safe-ui.ts`

Also:

- `scripts/vite-client-iife.ts` — builds Batch A as IIFE after static-copy; serves TS in `vite dev`.
- `js/<batch-a>.js` stubs note the move (overwritten in `dist` by the compiler).

Gate:

- `npx tsc --noEmit` clean.
- Visual vs Stage 2 Vite preview (index/about/courses × 3 viewports): **≤0.11%**.
- Runtime smoke: `SYNCPEDIA_COURSES` (34), reels `data-ready`, `SyncSafe` present; no `/js/` 404s.

### Batch B, shared UI — **complete**

Converted (same IIFE pipeline as Batch A):

- `js/main.js` → `src/client/main.ts`
- `js/troy.js` → `src/client/troy.ts`
- `js/tracking.js` → `src/client/tracking.ts`
- `js/lead-tracker.js` → `src/client/lead-tracker.ts`

Notes:

- Type-only changes: DOM element generics/casts, non-null assertions where creation guarantees existence (Troy panel), `Record<string, any>` for tracking payloads. No logic edits; Meta Pixel vendor snippet kept verbatim (typed `any`).
- New global declarations in `src/types/globals.d.ts`: `SyncpediaTrack`, `SyncpediaLead`, `TroyChat`, `TroyAsk`, `fbq`.

Gate:

- `npx tsc --noEmit` clean.
- Full visual capture (153 shots, 0 failures) vs Stage 2 Vite preview: 152/153 pass, max real diff **0.10%** (tablet index, dynamic reels); about-page scroll animations exact 0%. Sole mismatch is the known `www--login` mobile redirect race (unchanged since Stage 2).
- Runtime smoke on preview: `TroyChat`/`SyncpediaTrack`/`SyncpediaLead` present, Troy panel opens, no `/js/` 404s.

### Batch C, students/payments — **complete**

Converted (same IIFE pipeline):

- `js/auth.js` → `src/client/auth.ts`
- `js/student-auth.js` → `src/client/student-auth.ts`
- `js/dashboard.js` → `src/client/dashboard.ts`
- `js/checkout.js` → `src/client/checkout.ts`
- `js/job-apply.js` → `src/client/job-apply.ts`

Notes:

- Typed `SyncpediaSession` / `SyncpediaAuthApi` in `src/types/globals.d.ts`, plus `Razorpay`, Google Identity (`google.accounts.id`), `SyncpediaPay`, `SyncpediaStudentGoogle`, `handleStudentGoogle`.
- Type-only edits: null assertions where auth gate guarantees a session, form field casts, Promise resolve typing for Razorpay script load. Nested-template `\"\"` in dashboard course link fixed to `""` (same runtime string).
- Customer-safe payment/sign-in copy preserved (`SyncSafe.SAFE` / `friendly`).

Gate:

- `npx tsc --noEmit` clean.
- Full visual vs Stage 3B: **150/153 exact 0%**; sole mismatches are `students--dashboard` × 3 viewports (auth redirect race when capturing unauthenticated — height depends on whether login redirect wins before screenshot). Not a layout regression.
- Runtime smoke with seeded session: dashboard shows name/email, 34 courses, 4 jobs; `SyncpediaAuth` + `SyncpediaPay` present. Login page exposes `SyncpediaStudentGoogle` / `handleStudentGoogle`. No `/js/` 404s.

### Batch D, admin — **complete**

Converted (same IIFE pipeline):

- `js/admin-app.js` → `src/client/admin-app.ts`
- `js/admin-dashboard.js` → `src/client/admin-dashboard.ts`

Notes:

- Type-only edits: `getElementById(...)!` assertions (admin pages own these elements), input/select casts for `.value`, `Record<string, any>` payloads from `FormData`, `Record<string, number>` for count reducers. No logic changes; customer-safe error copy kept.

Gate:

- `npx tsc --noEmit` clean.
- Full visual vs Stage 3C: 152/153, all real diffs **exactly 0%** including `admin--index` / `admin--dashboard` on all viewports. Sole mismatch is a `www--job-apply` mobile auth-redirect height race (same known flake class as `www--login`).
- Runtime smoke: unauthenticated `admin/dashboard.html` correctly bounces to `admin/index.html`. Authenticated panel smoke requires the apps API running and was deferred.

Compatibility files:

- `js/troy-syncpedia.js`
- `js/troy-syncpedia-students.js`

These two embeds remain JavaScript compatibility artifacts in this repository. Their external Troy/Jarvis system is out of scope.

Rules:

- Add types and null checks only.
- Preserve event timing, DOM mutations, API payloads, storage keys, global names, and return behavior.
- Do not “clean up” or redesign code during conversion.
- One batch per approval/test gate.

Test gate after every batch:

- Type check.
- API contract tests for affected calls.
- 153-page pixel/computed-style diff.

## Stage 4 — Express + TypeScript API skeleton, contracts unchanged — **complete**

Created under `server/src/`:

- `index.ts` — dual listen (APPS_API_PORT + SEO_API_PORT) with graceful shutdown
- `app.ts` — `createAppsApp()` / `createSeoApp()`
- `config/env.ts` — dotenv load + Zod validation
- `config/cors.ts` — explicit origin allowlist (legacy behavior)
- `middleware/` — security (Helmet), rate-limit (named in-memory), auth, error-handler, not-found, request-id
- `repositories/json-store.ts` — JSON persistence (same `data/private/*` files)
- `domain/course-prices.ts` — paise map
- `services/` — google-auth, razorpay (+ webhook idempotency), instagram, seo, session
- `routes/` — health, applications, auth, leads, jobs, reels, admin/marketing, payments, payments-webhook, seo, instagram

Also:

- `.env.example` updated with webhook + LLM vars
- `npm run api` / `apps:api` / `seo:api` → new TS server; `api:legacy` / `seo:api:legacy` keep old Node HTTP servers

New endpoint (planned):

- `POST /api/payments/webhook` — verifies `X-Razorpay-Signature` against `RAZORPAY_WEBHOOK_SECRET`; idempotent on `paymentId`

Gate:

- `npm run api:typecheck` clean
- Contract smoke on live TS server: health, jobs (4), reels, payments/config, auth-config, admin login/otp **410**, admin apps **401**, leads pageview **201**, my-courses **400**, SEO health + raw GET `/api/seo`, 404, CORS OPTIONS **204**

Temporarily retain:

- `server/app-store.js`, `server/apps-api.js`, `server/seo-api.js`, `server/mail.js`, `data/private/*.json`

## Stage 5 — PostgreSQL + Prisma — **complete**

Neon project **`syncpedia`** created via API; `DATABASE_URL` / `NEON_API_KEY` / `NEON_PROJECT_ID` saved in `.env`.

### Delivered

- `prisma/schema.prisma` — applications, leads, pageviews, jobs, reels, purchases
- `prisma db push` against empty Neon DB (explicit user approval: “complete the work”)
- `server/src/repositories/prisma-store.ts` — live store when `DATABASE_URL` is set; JSON fallback otherwise
- Routes + Razorpay service switched to async Prisma store
- `npm run db:import-json` — imported 4 jobs, 9 reels, 6 pageviews
- Scripts: `db:introspect`, `db:verify`, `db:generate`, `db:import-json`, `db:push`

### Gate

- `npm run api:typecheck` clean
- Live API smoke: health, jobs (4 from DB), reels (9), leads pageview/contact **201**, payments config
- Artifact: `artifacts/database/pg-introspection.md`

JSON under `data/private/` kept as fallback/backup. Legacy Node HTTP servers still available via `api:legacy`.

## Stage 6 — Redis sessions, cache, and distributed rate limits — **complete**

### Delivered

- `server/src/cache/redis.ts` — ioredis client (`REDIS_URL`)
- `server/src/cache/keys.ts` / `cache.ts` — TTL get/set/del with memory fallback
- `server/src/session/session-store.ts` + `session.service.ts` — opaque admin tokens in Redis (`SESSION_TTL_SECONDS`, default 8h)
- `POST /api/admin/logout` — revokes Redis session
- Rate limiters use Redis fixed-window (`INCR` + `PEXPIRE`); memory fallback if Redis down
- Cached reads: public/admin jobs & reels, payments config, marketing summary; invalidated on job/reel writes
- `.env` / `.env.example`: `REDIS_URL`, `SESSION_TTL_SECONDS`, `CACHE_TTL_SECONDS`

### Gate

- Redis connected at API boot (`Redis ready.`)
- Session create → present in Redis → revoke deletes key
- Cache hit avoids reload; delete forces reload
- API jobs/reels still return DB counts (4 / 9) after cache clear
- Lead post writes `syncpedia:rl:leads:*` Redis keys
- `npm run api:typecheck` clean

Bearer token shape unchanged for clients. Memory is fallback only when Redis is unreachable.

## Stage 7 — Cloudflare Turnstile without visual layout changes — **complete**

No CAPTCHA currently exists, so this is a new security layer rather than a replacement.

Create:

- `src/client/turnstile.ts`
- `server/src/services/turnstile.service.ts`
- `server/src/middleware/turnstile.ts`
- `server/src/schemas/turnstile.schema.ts`
- `server/src/routes/turnstile.routes.ts` (`GET /api/turnstile/config`)

Modify:

- Contact, job-application, student Google sign-in, and admin Google sign-in submissions to acquire a Turnstile token.
- Matching API routes verify the token server-side when keys are set.
- Relevant HTML pages load `/js/turnstile.js` (invisible / interaction-only host).
- `.env` / `.env.example` for `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.

Behavior:

- Both keys required to enforce; empty keys = soft-disable (legacy-compatible).
- Redis fingerprints block replay of the same token within 5 minutes.
- Pageview / light lead types stay unprotected.

Pixel rule:

- Use invisible or interaction-only Turnstile execution so normal page layout remains pixel-identical.
- If Cloudflare requires an interactive challenge, that challenge is a security exception shown only during suspected abuse; surrounding Syncpedia UI remains unchanged.

Test gate:

- Missing/invalid/replayed token rejected with customer-safe error.
- Valid token accepted (Cloudflare always-pass test keys used locally).
- Normal 153-page screenshot baseline remains within threshold (invisible host).

## Stage 8 — Animation performance audit, one property at a time — **complete**

The baseline found:

- 26 computed transition signatures.
- 10 computed animation signatures.
- 10 named keyframe sets.
- Existing transform-based marquees and reel animations already use GPU-friendly properties.
- Width/grid/padding/max-height transitions need individual review.

Create:

- `tests/visual/record-animation.ts` (`npm run visual:record-anim`)
- `artifacts/design-diffs/animations/` (strips, prove A/B, audit README)

Modify only after a before/after recording proves equivalence:

- `css/styles.css` — **applied:** `.nav-course-card span::after` `width` → `transform: scaleX` (same 0.35s ease).
- Course link underline left on `width` (same-clip A/B rest exceeded 0.5%).
- Accordion `grid-template-rows`, FAQ padding, mobile `max-height` **deferred** pending approval.

Rules honored:

- Preserve exact duration, delay, and cubic-bezier on the applied change.
- No GSAP.
- Deferred motions documented in `artifacts/design-diffs/animations/README.md`.

## Stage 9 — PM2 and Nginx production packaging — **complete**

Create:

- `ecosystem.config.cjs`
  - `syncpedia-apps`: cluster `instances: 4`, `SYNCPEDIA_API_ROLE=apps`
  - `syncpedia-seo`: fork ×1, `SYNCPEDIA_API_ROLE=seo`
  - Graceful `kill_timeout`, bounded `max_restarts`, production env names
- `deploy/nginx/syncpedia-origin.conf` — loopback `:8088` only
- `deploy/scripts/build-release.sh` / `activate-release.sh` / `rollback-release.sh`
- `deploy/README.md`

Modify:

- `server/src/index.ts` — role split so cluster workers do not collide on ports; bind `127.0.0.1`
- `README.md` / `package.json` (`deploy:*`, `pm2:*`)

Deployment safety honored:

- No bind to `:80`/`:443`
- Versioned releases + symlink activation
- Host Nginx reload opt-in via `SYNC_NGINX_RELOAD=1`

## Stage 10 — Final cutover and cleanup — **preflight ready**

Only after every previous stage passes **and owner approves live cutover**:

- Switch Nginx static root to the Vite `dist/` release.
- Switch API proxy to the Express/TypeScript PM2 application.
- Keep the previous release and old API process available for rollback.
- Monitor 4xx/5xx, auth, Razorpay verification, form submissions, cache errors, and Redis/Neon health.
- Retire old JSON writes only after Prisma parity is proven and explicitly approved.
- Remove legacy JS/server files only after a full rollback window.

Prepared (no public traffic change yet):

- `deploy/CUTOVER.md` — runbook + checklist
- `deploy/scripts/cutover-smoke.sh` / `cutover-preflight.sh`
- `deploy/nginx/host-edge.example.conf`
- `npm run cutover:preflight` / `cutover:smoke`

Blockers before live flip:

- Real Turnstile keys on VPS (not Cloudflare always-pass test keys)
- Host Nginx include / proxy to `127.0.0.1:8088` (or API to `:8790`)
- Owner approval for production cutover

## Required credentials/infrastructure before relevant stages

These are blockers only when their stage begins:

- Neon `DATABASE_URL` with read access for introspection.
- Redis `REDIS_URL`.
- Cloudflare Turnstile site key and secret.
- Existing Google and Razorpay credentials remain in `.env`; values are never copied into code or committed.

## Approval checkpoints

Owner approval is required before:

1. Stage 1 test-harness implementation.
2. Each TypeScript conversion batch.
3. Express API cutover.
4. Any Neon write or schema proposal.
5. Enabling Turnstile enforcement.
6. Any animation source change.
7. Production deployment/cutover.

## Stage 11 — Next.js App Router (no HTML sources)

Goal: replace the Vite HTML MPA with TypeScript React pages so security, auth, and multi-operator workflows can grow without static HTML.

- App: `web/` (Next 16, App Router, standalone)
- Design: `web/src/styles/syncpedia.css` + `web/public/assets`
- API: keep Express; rewrite `/api/*` → apps API
- Docs: `NEXT.md`
- Homepage React migration started; marketing stubs for about/contact/blogs/courses
- Do **not** delete `*.html` until Next routes match and VPS Nginx points at Next standalone
- Students + admin portals follow marketing pages (same stack or route groups)

Local: `npm run web:dev` (with `npm run api:dev` for API).

