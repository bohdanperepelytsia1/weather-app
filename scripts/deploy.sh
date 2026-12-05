#!/usr/bin/env bash
# Deploys GitHub main of the weather app, if it is new. Runs as the deploy user, without sudo.
#
# Started every few minutes by weather-deploy.timer, and by hand:
#   /opt/weather/scripts/deploy.sh           deploy origin/main if it is not live yet
#   /opt/weather/scripts/deploy.sh --force   deploy it even if it failed before or was rolled back
#
# 1. git fetch; nothing new (or a commit marked to skip) -> exit 0 quietly.
# 2. Checkout, npm ci, lint, typecheck, test, build. Any failure: production stays as it is,
#    and the commit is marked so the timer does not rebuild it every few minutes.
# 3. dist/ -> releases/<sha>, atomic switch of the `current` symlink. nginx is not reloaded.
# 4. The last few releases are kept for scripts/rollback.sh.
#
# Paths can be overridden for a test run (WEATHER_* below); the server uses the defaults.
set -euo pipefail

REPO=${WEATHER_REPO:-/opt/weather}
WWW=${WEATHER_WWW:-/var/www/weather}
BRANCH=${WEATHER_BRANCH:-main}
KEEP_RELEASES=${WEATHER_KEEP_RELEASES:-5}
INSTALLED_NGINX_CONF=${WEATHER_INSTALLED_NGINX_CONF:-/etc/nginx/sites-available/weather.conf}

STATE="$WWW/state"
RELEASES="$WWW/releases"
HISTORY="$STATE/releases.log"   # one line per deploy: <UTC time> <short sha> <full sha>
SKIP="$STATE/skip"              # skip/<full sha>: failed build or rolled back, with the reason

log() { printf '%s\n' "$*"; }

# Marks the commit so the timer leaves it alone, then stops with an error.
fail() {
  local sha=$1 reason=$2
  mkdir -p "$SKIP"
  printf '%s %s\n' "$(date -u +%FT%TZ)" "$reason" >"$SKIP/$sha"
  log "Deploy of ${sha:0:12} failed: $reason. Production is unchanged."
  log "The timer will skip this commit; push a fix, or run deploy.sh --force."
  exit 1
}

# Node from the system, or from nvm for the deploy user (the timer starts without a profile).
use_node() {
  if ! command -v node >/dev/null 2>&1 && [ -s "$HOME/.nvm/nvm.sh" ]; then
    # nvm reads unset variables: not under `set -u`.
    set +u
    # shellcheck disable=SC1091
    . "$HOME/.nvm/nvm.sh"
    nvm use --silent >/dev/null
    set -u
  fi
  command -v node >/dev/null 2>&1 || return 1
  local want have
  want=$(tr -d ' \r\nv' <.nvmrc)
  have=$(node -p 'process.versions.node.split(".")[0]')
  [ "${want%%.*}" = "$have" ] || { log "Node $have, but .nvmrc wants $want"; return 1; }
}

# Keeps the newest KEEP_RELEASES deployed releases (by the history) and the live one.
prune_releases() {
  local live=$1 keep dir name
  keep=$(awk '{ print $2 }' "$HISTORY" | tac | awk '!seen[$0]++' | head -n "$KEEP_RELEASES")
  for dir in "$RELEASES"/*/; do
    [ -d "$dir" ] || continue
    name=$(basename "$dir")
    [ "$name" = "$live" ] && continue
    grep -qx "$name" <<<"$keep" || rm -rf "$dir"
  done
}

# The whole script is read before it runs: `git checkout` below rewrites this very file, and
# bash would otherwise go on reading the new version from the middle.
main() {
  local force=false
  case "${1:-}" in
    --force) force=true ;;
    "") ;;
    *) log "Usage: deploy.sh [--force]"; exit 2 ;;
  esac

  mkdir -p "$STATE" "$RELEASES"
  # The timer and a deploy by hand never run at once.
  exec 9>"$STATE/deploy.lock"
  if ! flock -n 9; then
    log "Another deploy is running."
    exit 0
  fi

  cd "$REPO"
  git fetch --quiet origin "$BRANCH"
  local target short live
  target=$(git rev-parse "origin/$BRANCH")
  short=${target:0:12}
  live=$(basename "$(readlink "$WWW/current" 2>/dev/null || echo none)")

  if ! $force; then
    [ "$live" = "$short" ] && exit 0
    [ -e "$SKIP/$target" ] && exit 0
  fi
  rm -f "$SKIP/$target"

  log "Deploying $short: $(git log -1 --format=%s "$target")"
  git checkout --quiet --force --detach "$target"
  git clean -fdxq

  use_node || fail "$target" "no suitable Node"
  log "==> npm ci";            npm ci --no-audit --no-fund || fail "$target" "npm ci"
  log "==> npm run lint";      npm run lint || fail "$target" "lint"
  log "==> npm run typecheck"; npm run typecheck || fail "$target" "typecheck"
  log "==> npm test";          npm test || fail "$target" "tests"
  log "==> npm run build";     npm run build || fail "$target" "build"

  # Copied in full under a temporary name, then renamed: nginx never sees half a release.
  local staging="$RELEASES/.staging-$short"
  rm -rf "$staging"
  cp -a dist "$staging"
  rm -rf "${RELEASES:?}/$short"
  mv -T "$staging" "$RELEASES/$short"

  # Atomic switch: rename() replaces the symlink in one step.
  ln -sfn "releases/$short" "$WWW/current.tmp"
  mv -T "$WWW/current.tmp" "$WWW/current"
  printf '%s %s %s\n' "$(date -u +%FT%TZ)" "$short" "$target" >>"$HISTORY"
  prune_releases "$short"

  log "Live: $short ($(date -u +%FT%TZ))."
  if [ -r "$INSTALLED_NGINX_CONF" ] && ! cmp -s deploy/nginx/weather.conf "$INSTALLED_NGINX_CONF"; then
    log "Note: deploy/nginx/weather.conf has changed. Apply it with scripts/update-nginx-conf.sh."
  fi
}

main "$@"; exit
