#!/usr/bin/env bash
# Roll back to the previous Syncpedia release symlink (Stage 9).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
RELEASES_DIR="${SYNCPEDIA_RELEASES_DIR:-$ROOT/artifacts/releases}"
CURRENT_LINK="${SYNCPEDIA_CURRENT:-$ROOT/artifacts/current}"

TARGET="${1:-}"
if [[ -z "$TARGET" && -f "$RELEASES_DIR/previous-link" ]]; then
  TARGET="$(cat "$RELEASES_DIR/previous-link")"
fi

if [[ -z "$TARGET" ]]; then
  echo "usage: $0 /absolute/path/to/previous/release" >&2
  echo "   or: rely on $RELEASES_DIR/previous-link from last activate" >&2
  exit 1
fi

if [[ ! -d "$TARGET/dist" ]]; then
  echo "error: rollback target missing dist: $TARGET" >&2
  exit 1
fi

echo "==> rollback current -> $TARGET"
ln -sfn "$TARGET" "$CURRENT_LINK"

if command -v pm2 >/dev/null 2>&1; then
  (
    cd "$CURRENT_LINK"
    export SYNCPEDIA_ROOT="$CURRENT_LINK"
    pm2 reload ecosystem.config.cjs --env production --update-env || pm2 start ecosystem.config.cjs --env production
    pm2 save
  )
fi

if [[ "${SYNC_NGINX_RELOAD:-0}" == "1" ]] && command -v nginx >/dev/null 2>&1; then
  nginx -t && nginx -s reload
fi

curl -fsS "http://127.0.0.1:8790/api/health" && echo || echo "warning: apps health check failed"
echo "==> rollback complete"
