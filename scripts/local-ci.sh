#!/usr/bin/env bash
# Runs the same checks as .github/workflows/ci.yml on this machine, then optionally
# deploys with the local Wrangler login. The three browser suites run in Linux
# containers (like GitHub's runners), so Firefox works even where it cannot start
# on macOS. Only committed code is tested and deployed.
#
#   scripts/local-ci.sh            validate + Chromium, Firefox and WebKit tests
#   scripts/local-ci.sh --deploy   the same, then build and deploy to Cloudflare
#
# Needs Docker running and `pnpm exec wrangler login` for --deploy.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
deploy=false
[[ "${1:-}" == "--deploy" ]] && deploy=true

if [[ -n "$(git status --porcelain)" ]]; then
  echo "Commit or stash your changes first: only committed code is tested and deployed." >&2
  exit 1
fi
commit=$(git rev-parse --short HEAD)

playwright=$(node -p "require('@playwright/test/package.json').version")
node_major=$(cut -d. -f1 < .nvmrc)
pnpm_version=$(node -p "require('./package.json').packageManager.split('@')[1]")
image="imagefold-ci:pw${playwright}-node${node_major}-pnpm${pnpm_version}"

echo "== $commit: validate"
pnpm validate

if ! docker image inspect "$image" > /dev/null 2>&1; then
  echo "== Building $image (first run only)"
  docker build -q -t "$image" - << EOF
FROM mcr.microsoft.com/playwright:v${playwright}-noble
RUN npm install -g n pnpm@${pnpm_version} && n ${node_major} && hash -r && node -v
EOF
fi

logs=test-results/local-ci
rm -rf "$logs"
mkdir -p "$logs"
echo "== $commit: Chromium, Firefox and WebKit in parallel (logs in $logs/)"
started=$SECONDS
pids=()
for browser in chromium firefox webkit; do
  # A fresh clone of HEAD with full history: the sitemap dates pages by their last commit.
  # The three suites share this machine instead of one runner each, so a slow test gets
  # 60 s instead of 30 s; WebKit hit 30 s on different heavy tests from run to run.
  docker run --rm --ipc=host -e CI=true \
    -v "$PWD:/repo:ro" -v "$PWD/$logs:/out" -v imagefold-pnpm-store:/pnpm-store \
    "$image" bash -c "
      set -e
      git config --global --add safe.directory '*'
      git clone -q /repo /work && cd /work && git checkout -q $commit
      pnpm config set store-dir /pnpm-store > /dev/null
      pnpm install --frozen-lockfile --reporter=silent
      pnpm build > /dev/null
      status=0
      pnpm exec playwright test --project=$browser --workers=1 --timeout=60000 --reporter=line || status=\$?
      [ \$status -eq 0 ] || cp -r test-results /out/$browser-results
      exit \$status
    " > "$logs/$browser.log" 2>&1 &
  pids+=($!)
done

failed=()
for i in 0 1 2; do
  browser=$(echo chromium firefox webkit | cut -d' ' -f$((i + 1)))
  if wait "${pids[$i]}"; then
    echo "   $browser: passed ($(grep -Eo '[0-9]+ passed' "$logs/$browser.log" | tail -1))"
  else
    echo "   $browser: FAILED, see $logs/$browser.log"
    failed+=("$browser")
  fi
done
echo "   $(( (SECONDS - started) / 60 )) min"

if (( ${#failed[@]} )); then
  echo "== Not deployed: ${failed[*]} failed." >&2
  exit 1
fi

if $deploy; then
  echo "== $commit: deploy to Cloudflare"
  pnpm run deploy
fi
