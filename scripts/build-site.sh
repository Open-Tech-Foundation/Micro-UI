#!/usr/bin/env bash
#
# Builds website/ into website/dist on a fresh Linux or macOS host. Written
# for Cloudflare Workers Builds (the site is a standalone pnpm project inside
# this monorepo, so the script anchors on the repository root and builds the
# website from there):
#
#   Root directory      (repository root)
#   Build command       bash scripts/build-site.sh
#   Deploy command      cd website && npx wrangler deploy
#   Variables           SKIP_DEPENDENCY_INSTALL=1   (this script installs)
#                       GITHUB_TOKEN=<read-only>    (optional; last-updated dates)
#
#   ESDEV_VERSION=0.30.0  build with that esdev release instead of the newest.
set -euo pipefail

repo_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
site="$repo_root/website"

# "Last updated" dates and the sitemap's <lastmod> come from each page's last
# commit. A shallow clone has one commit, which would date every page to it.
if [ "$(git -C "$repo_root" rev-parse --is-shallow-repository 2>/dev/null)" = true ]; then
  git -C "$repo_root" fetch --unshallow --quiet ||
    echo "warning: could not fetch full history; pages will show the latest commit's date" >&2
fi

# Install esdev from the official installer, not from npm: the site's build
# uses its native compiler plugin and prerender step.
curl -fsSL https://esrun.opentechf.org/install.sh | bash -s -- --only=esdev
export PATH="${ES_RUNTIME_INSTALL:-${ESRUN_INSTALL:-$HOME/.es-runtime}}/bin:$PATH"
esdev --version

# The repo pins pnpm in its root package.json; install that version when the
# host has none.
if ! command -v pnpm >/dev/null 2>&1; then
  pnpm_spec="$(node -p 'require(process.argv[1]).packageManager' "$repo_root/package.json")"
  npm install --global --silent "$pnpm_spec"
fi

pnpm --dir "$site" install --frozen-lockfile
pnpm --dir "$site" run build
