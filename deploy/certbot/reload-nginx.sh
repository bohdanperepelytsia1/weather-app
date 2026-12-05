#!/bin/sh
# certbot deploy hook for the weather certificate only: given with --deploy-hook at the first
# issuance, it is stored in /etc/letsencrypt/renewal/<domain>.conf and does not run for the
# other site's certificates.
#
# Runs as root. Installed as a root-owned copy, /usr/local/sbin/weather-reload-nginx
# (docs/SERVER-SETUP.md, section 4.1): /opt/weather belongs to the deploy user.
#
# nginx -t first: a broken config is not reloaded, and nginx keeps serving with the old
# certificate until it is fixed.
set -eu

/usr/sbin/nginx -t -q
/usr/bin/systemctl reload nginx
