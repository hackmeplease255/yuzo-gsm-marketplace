#!/usr/bin/env bash
# TECHFIXUNLOCKER HUB - activate an uploaded release. Run as root on the VPS.
set -euo pipefail

APP_DIR="/opt/techfixunlocker"
RELEASES_DIR="$APP_DIR/releases"
CURRENT_LINK="$APP_DIR/current"
TARBALL="/tmp/techfix-release.tar.gz"
ENV_FILE="/etc/techfixunlocker.env"
TIMESTAMP="$(date +%Y%m%d%H%M%S)"
RELEASE_DIR="$RELEASES_DIR/release-$TIMESTAMP"
BACKUP_DIR="/opt/backups/techfix-release-$TIMESTAMP"
PREVIOUS_TARGET=""

# Install optional migration/runtime files uploaded by deploy.ps1.
if [ -f /tmp/techfix-start.sh ]; then
  install -m 755 -o root -g techfix /tmp/techfix-start.sh "$APP_DIR/start.sh"
fi
if [ -f /tmp/techfix-ecosystem.config.cjs ]; then
  install -m 640 -o root -g techfix /tmp/techfix-ecosystem.config.cjs "$APP_DIR/ecosystem.config.cjs"
fi

# Merge the public Supabase values into the runtime env file without wiping
# server-only secrets (service role key, Fimi Pay keys) stored on this VPS.
if [ -f /tmp/techfix-public.env ]; then
  {
    if [ -f "$ENV_FILE" ]; then
      grep -v -E '^(SUPABASE_URL|SUPABASE_PUBLISHABLE_KEY|SUPABASE_PROJECT_ID)=' "$ENV_FILE" || true
    fi
    cat /tmp/techfix-public.env
  } > /tmp/techfix-env.new
  install -m 640 -o root -g techfix /tmp/techfix-env.new "$ENV_FILE"
  sed -i 's/\r$//' "$ENV_FILE"
  rm -f /tmp/techfix-env.new /tmp/techfix-public.env
fi

if [ ! -f "$TARBALL" ]; then
  echo "Missing $TARBALL" >&2
  exit 1
fi

mkdir -p "$RELEASES_DIR" "$APP_DIR" "$BACKUP_DIR"

# Remember the currently active release before replacing the link.
if [ -e "$CURRENT_LINK" ] || [ -L "$CURRENT_LINK" ]; then
  if [ -L "$CURRENT_LINK" ]; then
    PREVIOUS_TARGET="$(readlink -f "$CURRENT_LINK" 2>/dev/null || true)"
  elif [ -d "$CURRENT_LINK" ]; then
    PREVIOUS_TARGET="$RELEASES_DIR/legacy-$TIMESTAMP"
    mv "$CURRENT_LINK" "$PREVIOUS_TARGET"
  fi
  if [ -n "$PREVIOUS_TARGET" ] && [ -d "$PREVIOUS_TARGET" ]; then
    tar -czf "$BACKUP_DIR/previous-release.tar.gz" -C "$(dirname "$PREVIOUS_TARGET")" "$(basename "$PREVIOUS_TARGET")"
  fi
fi

# Extract the uploaded build into a new release directory.
mkdir -p "$RELEASE_DIR"
tar -xzf "$TARBALL" -C "$RELEASE_DIR"

# Preserve ownership and safe permissions.
chown -R techfix:techfix "$RELEASE_DIR"
find "$RELEASE_DIR" -type d -exec chmod 755 {} +
find "$RELEASE_DIR" -type f -exec chmod 644 {} +

# Validate required application files before activation.
for required in server/index.mjs nitro.json; do
  if [ ! -f "$RELEASE_DIR/$required" ]; then
    echo "Missing required file: $required" >&2
    exit 1
  fi
done
if [ ! -d "$RELEASE_DIR/public/assets" ]; then
  echo "Missing required directory: public/assets" >&2
  exit 1
fi

# Switch the production link to the new release.
ln -sfn "$RELEASE_DIR" "$CURRENT_LINK.new"
mv -Tf "$CURRENT_LINK.new" "$CURRENT_LINK"

pm2 restart techfixunlocker --update-env

code="000"
for _ in $(seq 1 25); do
  code="$(curl -sL -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/ || true)"
  if [ "$code" = "200" ]; then
    break
  fi
  sleep 1
done

https_code="000"
for _ in $(seq 1 25); do
  https_code="$(curl -sL -o /dev/null -w '%{http_code}' https://techfixunlockerhub.shimbawifi.xyz/ || true)"
  if [ "$https_code" = "200" ]; then
    break
  fi
  sleep 1
done

if [ "$https_code" != "200" ]; then
  echo "Public HTTPS health check failed: $https_code" >&2
  code="$https_code"
fi

if [ "$code" != "200" ]; then
  echo "Health check failed after activation: $code" >&2
  if [ -n "$PREVIOUS_TARGET" ] && [ -d "$PREVIOUS_TARGET" ]; then
    echo "Restoring previous release: $PREVIOUS_TARGET" >&2
    ln -sfn "$PREVIOUS_TARGET" "$CURRENT_LINK.rollback"
    mv -Tf "$CURRENT_LINK.rollback" "$CURRENT_LINK"
    pm2 restart techfixunlocker --update-env
    rollback_code="000"
    for _ in $(seq 1 25); do
      rollback_code="$(curl -sL -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/ || true)"
      if [ "$rollback_code" = "200" ]; then
        break
      fi
      sleep 1
    done
    echo "Rollback health check: $rollback_code" >&2
  fi
  exit 1
fi

echo "service : $(pm2 describe techfixunlocker | grep -m1 'status' || true)"
echo "app http: $code"
echo "release : $RELEASE_DIR"
echo "backup  : $BACKUP_DIR/previous-release.tar.gz"
pm2 save >/dev/null 2>&1 || true
rm -f "$TARBALL"