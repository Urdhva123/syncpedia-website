#!/usr/bin/env bash
# Build a versioned Syncpedia release directory (Stage 9).
# Does not activate the release and does not touch :80/:443.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
STAMP="${RELEASE_STAMP:-$(date -u +%Y%m%d-%H%M%S)}"
DEST_BASE="${SYNCPEDIA_RELEASES_DIR:-$ROOT/artifacts/releases}"
DEST="$DEST_BASE/$STAMP"

echo "==> Syncpedia build-release $STAMP"
echo "    root: $ROOT"
echo "    dest: $DEST"

cd "$ROOT"

if [[ ! -f package.json ]]; then
  echo "error: package.json not found in $ROOT" >&2
  exit 1
fi

echo "==> npm ci (or npm install)"
if [[ -f package-lock.json ]]; then
  npm ci
else
  npm install
fi

echo "==> prisma generate"
npx prisma generate

echo "==> vite build skipped (HTML pages removed — Next is the UI)"
# Keep an empty dist/ so older push scripts that check for dist/ still pass.
mkdir -p "$ROOT/dist"
printf '%s\n' 'Syncpedia UI is Next.js (web/). Legacy HTML MPA removed.' > "$ROOT/dist/README.txt"

echo "==> Next.js web build (standalone for PM2 syncpedia-web)"
if [[ -f web/package-lock.json ]]; then
  npm ci --prefix web
else
  npm install --prefix web
fi
npm run web:build
# standalone needs static assets beside server.js
WEB_STANDALONE="$ROOT/web/.next/standalone"
if [[ -d "$WEB_STANDALONE" ]]; then
  mkdir -p "$WEB_STANDALONE/web"
  rsync -a "$ROOT/web/public/" "$WEB_STANDALONE/public/" 2>/dev/null || true
  rsync -a "$ROOT/web/.next/static/" "$WEB_STANDALONE/web/.next/static/" 2>/dev/null \
    || rsync -a "$ROOT/web/.next/static/" "$WEB_STANDALONE/.next/static/" 2>/dev/null || true
fi

echo "==> api typecheck"
npm run api:typecheck

mkdir -p "$DEST"

echo "==> copy release payload"
# Static site (legacy)
rsync -a --delete dist/ "$DEST/dist/"

# Next standalone UI
if [[ -d "$ROOT/web/.next/standalone" ]]; then
  mkdir -p "$DEST/web/.next"
  rsync -a "$ROOT/web/.next/standalone/" "$DEST/web/.next/standalone/"
  rsync -a "$ROOT/web/public/" "$DEST/web/public/" 2>/dev/null || true
  rsync -a "$ROOT/web/.next/static/" "$DEST/web/.next/static/" 2>/dev/null || true
  # Prefer copying static into standalone tree for next start
  mkdir -p "$DEST/web/.next/standalone/.next"
  rsync -a "$ROOT/web/.next/static/" "$DEST/web/.next/standalone/.next/static/" 2>/dev/null || true
  rsync -a "$ROOT/web/public/" "$DEST/web/.next/standalone/public/" 2>/dev/null || true
fi

# Runtime needed on VPS
rsync -a \
  --exclude node_modules \
  --exclude artifacts \
  --exclude .git \
  --exclude dist \
  --exclude 'data/private' \
  --exclude 'web/node_modules' \
  --exclude 'web/.next' \
  package.json package-lock.json ecosystem.config.cjs prisma server deploy scripts src css js data assets admin students blogs web \
  "$DEST/" 2>/dev/null || true

# Ensure critical paths exist even if some dirs are empty
mkdir -p "$DEST/server/src" "$DEST/deploy/nginx" "$DEST/deploy/scripts"
cp -f ecosystem.config.cjs "$DEST/"
cp -f package.json "$DEST/"
[[ -f package-lock.json ]] && cp -f package-lock.json "$DEST/"
rsync -a server/ "$DEST/server/"
rsync -a deploy/ "$DEST/deploy/"
rsync -a prisma/ "$DEST/prisma/" 2>/dev/null || true

# Re-copy Next standalone after generic web sync (authoritative)
if [[ -d "$ROOT/web/.next/standalone" ]]; then
  mkdir -p "$DEST/web/.next/standalone/.next"
  rsync -a --delete "$ROOT/web/.next/standalone/" "$DEST/web/.next/standalone/"
  rsync -a "$ROOT/web/.next/static/" "$DEST/web/.next/standalone/.next/static/"
  rsync -a "$ROOT/web/public/" "$DEST/web/.next/standalone/public/"
  # Private curriculum PDFs for /curriculum-pdf/[slug] route
  mkdir -p "$DEST/web/content" "$DEST/web/.next/standalone/content"
  rsync -a "$ROOT/web/content/" "$DEST/web/content/"
  rsync -a "$ROOT/web/content/" "$DEST/web/.next/standalone/content/"
fi

# Record metadata
cat > "$DEST/RELEASE.json" <<EOF
{
  "stamp": "$STAMP",
  "builtAt": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "node": "$(node -v)",
  "role": "syncpedia-website"
}
EOF

echo "$STAMP" > "$DEST_BASE/latest-stamp"
echo "==> release ready: $DEST"
echo "    activate with: SYNCPEDIA_RELEASE=$STAMP bash deploy/scripts/activate-release.sh"
