#!/usr/bin/env bash
# CI deployment activation for TECHFIX UNLOCKER HUB.
# Run as root on the configured Debian VPS.
set -Eeuo pipefail

APP_DIR="/opt/techfixunlocker"
APP_USER="techfix"
APP_GROUP="techfix"
APP_PORT="3000"
HOST_CHECK="153.75.245.38"
RUN_ID="${1:?GitHub Actions run ID is required}"
TARBALL="/tmp/techfix-ci-release-${RUN_ID}.tar.gz"
STAGE_DIR="${APP_DIR}/releases/${RUN_ID}"
CURRENT_DIR="${APP_DIR}/current"
PREVIOUS_DIR="${APP_DIR}/previous"
FAILED_DIR="${APP_DIR}/failed-${RUN_ID}"
CUTOVER_STARTED=0

rollback() {
  local exit_code=$?
  trap - ERR
  echo "Deployment failed; attempting automatic recovery." >&2
  systemctl stop techfixunlocker 2>/dev/null || true
  if [ "$CUTOVER_STARTED" -eq 1 ]; then
    if [ -d "$CURRENT_DIR" ]; then
      rm -rf "$FAILED_DIR"
      mv "$CURRENT_DIR" "$FAILED_DIR"
    fi
    if [ -d "$PREVIOUS_DIR" ]; then
      mv "$PREVIOUS_DIR" "$CURRENT_DIR"
      chown -R "$APP_USER:$APP_GROUP" "$CURRENT_DIR"
    fi
  fi
  rm -rf "$STAGE_DIR"
  rm -f "$TARBALL"
  systemctl restart techfixunlocker || true
  echo "Recovery attempted. Check the service status and journal." >&2
  exit "$exit_code"
}

if [ "$(id -u)" -ne 0 ]; then
  echo "Run this activation script as root." >&2
  exit 1
fi
if [ ! -f "$TARBALL" ]; then
  echo "Release archive not found: $TARBALL" >&2
  exit 1
fi
if ! id -u "$APP_USER" >/dev/null 2>&1; then
  echo "Application user '$APP_USER' does not exist. Run deploy/setup-vps.sh first." >&2
  exit 1
fi
if ! systemctl cat techfixunlocker >/dev/null 2>&1; then
  echo "techfixunlocker systemd service is not installed. Run deploy/setup-vps.sh first." >&2
  exit 1
fi

mkdir -p "${APP_DIR}/releases"
rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR"
tar -xzf "$TARBALL" -C "$STAGE_DIR"
test -s "$STAGE_DIR/server/index.mjs"
test -d "$STAGE_DIR/public/assets"
chown -R "$APP_USER:$APP_GROUP" "$STAGE_DIR"

trap rollback ERR
systemctl stop techfixunlocker
rm -rf "$PREVIOUS_DIR"
if [ -d "$CURRENT_DIR" ]; then
  mv "$CURRENT_DIR" "$PREVIOUS_DIR"
fi
CUTOVER_STARTED=1
mv "$STAGE_DIR" "$CURRENT_DIR"
chown -R "$APP_USER:$APP_GROUP" "$CURRENT_DIR"
systemctl start techfixunlocker

http_code="000"
for _ in $(seq 1 30); do
  http_code="$(curl --silent --show-error --output /dev/null --write-out '%{http_code}' \
    --max-time 5 -H "Host: $HOST_CHECK" "http://127.0.0.1:$APP_PORT/" 2>/dev/null || true)"
  if [ "$http_code" = "200" ]; then
    break
  fi
  sleep 1
done

if [ "$http_code" != "200" ]; then
  echo "Health check failed (HTTP $http_code)." >&2
  journalctl -u techfixunlocker -n 50 --no-pager || true
  false
fi

systemctl is-active --quiet techfixunlocker
rm -f "$TARBALL"
echo "Deployment successful."
echo "service : $(systemctl is-active techfixunlocker)"
echo "app http: $http_code"
echo "release : $RUN_ID"
trap - ERR
