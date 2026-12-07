#!/usr/bin/env bash
# Finds open PRs in popular repos that make a good capture.mjs subject: enough checks to overflow
# GitHub's ~5-row merge box, all finished, and at least one failing (so the red row shows).
# Needs the GitHub CLI (gh), signed in.
#
# Usage: scripts/find-pr.sh [MIN] [MAX] [owner/repo ...]
#   MIN/MAX: number of checks (default 12 and 30). Repos default to the list below.
# Output: "<checks> <failing> <url>", sorted by number of checks.
set -euo pipefail

min="${1:-12}"
max="${2:-30}"
shift $(( $# > 2 ? 2 : $# ))
repos=("$@")
if [ ${#repos[@]} -eq 0 ]; then
  repos=(
    withastro/astro vitejs/vite vuejs/core sveltejs/svelte honojs/hono biomejs/biome
    prettier/prettier oven-sh/bun nodejs/undici microsoft/playwright facebook/react
    tailwindlabs/tailwindcss remix-run/react-router denoland/deno astral-sh/uv
  )
fi

for repo in "${repos[@]}"; do
  gh pr list -R "$repo" --state open --limit 30 --json url,isDraft,statusCheckRollup --jq "
    .[] | select(.isDraft | not)
    | [.statusCheckRollup[] | (.conclusion // .state // \"\")] as \$s
    | (\$s | length) as \$n
    | (\$s | map(select(. == \"FAILURE\" or . == \"ERROR\" or . == \"TIMED_OUT\")) | length) as \$failed
    | (\$s | map(select(. == \"\" or . == \"PENDING\" or . == \"EXPECTED\")) | length) as \$pending
    | select(\$n >= $min and \$n <= $max and \$failed >= 1 and \$pending == 0)
    | \"\(\$n)\t\(\$failed)\t\(.url)\"
  " 2>/dev/null || echo "skipped $repo" >&2
done | sort -n
