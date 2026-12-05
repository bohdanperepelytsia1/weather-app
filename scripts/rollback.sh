#!/usr/bin/env bash
# Switches production back to an earlier release. Runs as the deploy user, without sudo.
#
#   /opt/weather/scripts/rollback.sh          the release deployed before the live one
#   /opt/weather/scripts/rollback.sh <sha>    a given release (its short sha, as in releases/)
#
# The release we leave is marked to skip, or weather-deploy.timer would deploy it again a few
# minutes later: origin/main still points at it. The next push deploys as usual; to bring the
# same commit back, run deploy.sh --force.
set -euo pipefail

WWW=${WEATHER_WWW:-/var/www/weather}
STATE="$WWW/state"
RELEASES="$WWW/releases"
HISTORY="$STATE/releases.log"
SKIP="$STATE/skip"

log() { printf '%s\n' "$*"; }

# The release deployed before the last deploy of `live`, skipping repeats and pruned ones.
previous_release() {
  local live=$1
  awk -v live="$live" '
    { short[NR] = $2 }
    $2 == live { at = NR }
    END { for (i = at - 1; i >= 1; i--) if (short[i] != live) print short[i] }
  ' "$HISTORY" | while read -r name; do
    if [ -d "$RELEASES/$name" ]; then
      printf '%s\n' "$name"
      break
    fi
  done
}

main() {
  mkdir -p "$STATE"
  exec 9>"$STATE/deploy.lock"
  if ! flock -n 9; then
    log "A deploy is running; try again when it ends."
    exit 1
  fi

  local live target full
  live=$(basename "$(readlink "$WWW/current")")
  if [ $# -gt 0 ]; then
    target=$1
  else
    [ -s "$HISTORY" ] || { log "No release history in $HISTORY."; exit 1; }
    target=$(previous_release "$live")
  fi
  if [ -z "$target" ] || [ ! -d "$RELEASES/$target" ]; then
    log "No release to go back to (kept: $(ls "$RELEASES" | tr '\n' ' '))."
    exit 1
  fi
  if [ "$target" = "$live" ]; then
    log "$live is already live."
    exit 0
  fi

  ln -sfn "releases/$target" "$WWW/current.tmp"
  mv -T "$WWW/current.tmp" "$WWW/current"

  full=$(awk -v live="$live" '$2 == live { full = $3 } END { print full }' "$HISTORY" 2>/dev/null || true)
  if [ -n "$full" ]; then
    mkdir -p "$SKIP"
    printf '%s rolled back to %s\n' "$(date -u +%FT%TZ)" "$target" >"$SKIP/$full"
  fi
  log "Live: $target (was $live). The timer will not deploy $live again; deploy.sh --force will."
}

main "$@"; exit
