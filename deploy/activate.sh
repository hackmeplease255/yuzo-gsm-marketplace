#!/usr/bin/env bash
# TECHFIXUNLOCKER HUB - activate an uploaded release. Run as root on the VPS.
set -euo pipefail

APP_DIR="/opt/techfixunlocker"
APP_PORT="3000"
HOST_CHECK="153.75.245.38"
TARBALL="/tmp/techfix-release.tar.gz"

if [ ! -f "$TARBALL" ]; then
  echo "Missing $TARBALL" >&2
  exit 1
fi

systemctl stop techfixunlocker 2>/dev/null || true
mkdir -p "$APP_DIR/current" "$APP_DIR/releases"
find "$APP_DIR/current" -mindepth 1 -delete
tar -xzf "$TARBALL" -C "$APP_DIR/current"
chown -R techfix:techfix "$APP_DIR"
rm -f "$TARBALL"

systemctl restart techfixunlocker

code="000"
for _ in $(seq 1 25); do
  code="$(curl -sL -o /dev/null -w '%{http_code}' -H "Host: $HOST_CHECK" http://127.0.0.1/ || true)"
  if [ "$code" = "200" ]; then
    break
  fi
  sleep 1
done

echo "service : $(systemctl is-active techfixunlocker)"
echo "app http: $code"
if [ "$code" != "200" ]; then
  journalctl -u techfixunlocker -n 40 --no-pager || true
  exit 1
fi
