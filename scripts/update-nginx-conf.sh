#!/usr/bin/env bash
# Installs deploy/nginx/weather.conf and reloads nginx, only if nginx -t accepts it.
# Run by hand as the deploy user after that file has changed (deploy.sh says when).
# The sudo rights it needs: deploy/sudoers.example.
#
# nginx -t checks the whole config, the other site's too. If it fails, the previous file goes
# back and nginx is not reloaded: both sites keep running on the old config.
set -euo pipefail

REPO=${WEATHER_REPO:-/opt/weather}
WWW=${WEATHER_WWW:-/var/www/weather}
SOURCE="$REPO/deploy/nginx/weather.conf"
TARGET=/etc/nginx/sites-available/weather.conf
BACKUP="$WWW/state/weather.conf.prev"
PLACEHOLDER=weather.example.invalid

log() { printf '%s\n' "$*"; }

main() {
  # Directives only: the comments in weather.conf name the placeholder on purpose.
  if grep -v '^[[:space:]]*#' "$SOURCE" | grep -qF "$PLACEHOLDER"; then
    log "$SOURCE still has the placeholder domain $PLACEHOLDER: put the real one in first."
    exit 1
  fi
  if [ ! -e "$TARGET" ]; then
    log "$TARGET is not there yet: the first install is by hand (docs/SERVER-SETUP.md, section 4)."
    exit 1
  fi
  if cmp -s "$SOURCE" "$TARGET"; then
    log "nginx already has this config."
    exit 0
  fi

  mkdir -p "$(dirname "$BACKUP")"
  cp "$TARGET" "$BACKUP"
  sudo -n /usr/bin/install -m 644 "$SOURCE" "$TARGET"

  if sudo -n /usr/sbin/nginx -t; then
    sudo -n /usr/bin/systemctl reload nginx
    log "nginx reloaded with the new config."
  else
    sudo -n /usr/bin/install -m 644 "$BACKUP" "$TARGET"
    log "nginx -t rejected the new config: the previous one is back, nginx was not reloaded."
    exit 1
  fi
}

main "$@"; exit
