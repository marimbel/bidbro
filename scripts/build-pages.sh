#!/usr/bin/env bash
# Static export for GitHub Pages. Server-only files (API routes, auth callback, middleware) cannot exist in an
# export, so the build runs on a copy of the project without them. Output: ./out
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
tar -C "$ROOT" --exclude=./node_modules --exclude=./.next --exclude=./out --exclude=./.git \
  --exclude=./src/app/api --exclude=./src/app/auth --exclude=./src/middleware.ts -cf - . | tar -C "$WORK" -xf -
ln -s "$ROOT/node_modules" "$WORK/node_modules"
(cd "$WORK" && PAGES=1 npx next build)
rm -rf "$ROOT/out" && cp -r "$WORK/out" "$ROOT/out"
touch "$ROOT/out/.nojekyll"   # serve the _next/ folder
[ -s "$ROOT/CNAME" ] && cp "$ROOT/CNAME" "$ROOT/out/CNAME"   # custom domain
echo "Static site written to out/ (base path: \"${PAGES_BASE_PATH-/bidbro}\")"
