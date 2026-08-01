#!/usr/bin/env bash
# Push the latest (or named) release to the VPS over SSH/rsync.
# Does NOT reload Nginx or flip Cloudflare — run activate-release.sh on the server after.
#
# Required:
#   SYNCPEDIA_SSH=user@213.210.37.247   # or user@syncpedia.in
# Optional:
#   SYNCPEDIA_SSH_KEY=~/.ssh/id_ed25519
#   SYNCPEDIA_REMOTE_ROOT=/var/www/syncpedia
#   SYNCPEDIA_RELEASE=<stamp>
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
RELEASES_DIR="${SYNCPEDIA_RELEASES_DIR:-$ROOT/artifacts/releases}"
REMOTE_ROOT="${SYNCPEDIA_REMOTE_ROOT:-/var/www/syncpedia}"
SSH_TARGET="${SYNCPEDIA_SSH:-}"

if [[ -z "$SSH_TARGET" ]]; then
  echo "Set SYNCPEDIA_SSH=user@host (example: deploy@213.210.37.247)" >&2
  exit 1
fi

STAMP="${SYNCPEDIA_RELEASE:-}"
if [[ -z "$STAMP" && -f "$RELEASES_DIR/latest-stamp" ]]; then
  STAMP="$(cat "$RELEASES_DIR/latest-stamp")"
fi
RELEASE="$RELEASES_DIR/$STAMP"
if [[ ! -d "$RELEASE/web/.next/standalone" && ! -d "$RELEASE/dist" ]]; then
  echo "error: missing $RELEASE/web/.next/standalone (and no dist/) — run npm run deploy:build first" >&2
  exit 1
fi

SSH_CMD=(ssh -o StrictHostKeyChecking=accept-new)
if [[ -n "${SYNCPEDIA_SSH_KEY:-}" ]]; then
  SSH_CMD+=(-i "$SYNCPEDIA_SSH_KEY")
fi

echo "==> push release $STAMP → $SSH_TARGET:$REMOTE_ROOT/releases/$STAMP"
"${SSH_CMD[@]}" "$SSH_TARGET" "mkdir -p '$REMOTE_ROOT/releases' '$REMOTE_ROOT/shared'"

rsync -az --delete -e "${SSH_CMD[*]}" \
  "$RELEASE/" "$SSH_TARGET:$REMOTE_ROOT/releases/$STAMP/"

echo "$STAMP" | "${SSH_CMD[@]}" "$SSH_TARGET" "cat > '$REMOTE_ROOT/releases/latest-stamp'"

echo "==> uploaded"
echo "    On VPS:"
echo "      export SYNCPEDIA_RELEASES_DIR=$REMOTE_ROOT/releases"
echo "      export SYNCPEDIA_CURRENT=$REMOTE_ROOT/current"
echo "      export SYNCPEDIA_SHARED_ENV=$REMOTE_ROOT/shared/.env"
echo "      export SYNCPEDIA_ROOT=$REMOTE_ROOT/current"
echo "      SYNCPEDIA_RELEASE=$STAMP bash $REMOTE_ROOT/releases/$STAMP/deploy/scripts/activate-release.sh"
