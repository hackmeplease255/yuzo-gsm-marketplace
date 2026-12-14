#!/usr/bin/env bash
# TECHFIXUNLOCKER HUB - one-time Debian 13 VPS bootstrap.
#
# Coexistence-safe: installs a private Node 22 in /opt/node22, leaves the
# existing system Node, nginx default site and the SHIMBA WIFI vhost untouched.
# The marketplace vhost becomes the port-80 default host, so plain-IP traffic
# lands here while api.shimbawifi.xyz keeps matching its own server block.
# Re-running is harmless.
set -euo pipefail

APP_USER="techfix"
APP_DIR="/opt/techfixunlocker"
NODE_DIR="/opt/node22"
NODE_VERSION="${NODE_VERSION:-v22.24.0}"
ENV_FILE="/etc/techfixunlocker.env"
APP_PORT="${APP_PORT:-3000}"
SERVER_NAMES="${SERVER_NAMES:-153.75.245.38}"

if [ "$(id -u)" -ne 0 ]; then
  echo "Run as root." >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y --no-install-recommends nginx ca-certificates curl tar xz-utils

# ---- private Node 22 (system node stays untouched for the existing apps) ----
need_node=1
if [ -x "$NODE_DIR/bin/node" ]; then
  major="$("$NODE_DIR/bin/node" -p 'process.versions.node.split(".")[0]')"
  if [ "$major" -ge 22 ]; then
    need_node=0
  fi
fi
if [ "$need_node" -eq 1 ]; then
  case "$(uname -m)" in
    x86_64) NARCH=x64 ;;
    aarch64 | arm64) NARCH=arm64 ;;
    *)
      echo "Unsupported CPU architecture: $(uname -m)" >&2
      exit 1
      ;;
  esac
  TMP_DIR="$(mktemp -d)"
  echo "Installing Node.js ${NODE_VERSION} into ${NODE_DIR}..."
  curl -fsSL "https://nodejs.org/dist/${NODE_VERSION}/node-${NODE_VERSION}-linux-${NARCH}.tar.xz" -o "$TMP_DIR/node.tar.xz"
  mkdir -p "$NODE_DIR"
  tar -xJf "$TMP_DIR/node.tar.xz" -C "$NODE_DIR" --strip-components=1 --no-same-owner
  rm -rf "$TMP_DIR"
fi
echo "Runtime node: $("$NODE_DIR/bin/node" -v)"

# ---- service account + app dirs ----
if ! id -u "$APP_USER" >/dev/null 2>&1; then
  useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin "$APP_USER"
fi
mkdir -p "$APP_DIR/current" "$APP_DIR/releases"
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

# ---- runtime environment (values are written by deploy.ps1) ----
if [ ! -f "$ENV_FILE" ]; then
  install -m 600 -o root -g root /dev/null "$ENV_FILE"
fi
chmod 600 "$ENV_FILE"

# ---- systemd unit ----
cat >/etc/systemd/system/techfixunlocker.service <<UNIT
[Unit]
Description=TECHFIXUNLOCKER HUB (TanStack Start SSR)
After=network.target

[Service]
Type=simple
User=${APP_USER}
Group=${APP_USER}
WorkingDirectory=${APP_DIR}/current
EnvironmentFile=${ENV_FILE}
Environment=NODE_ENV=production
Environment=HOST=127.0.0.1
Environment=PORT=${APP_PORT}
ExecStart=${NODE_DIR}/bin/node ${APP_DIR}/current/server/index.mjs
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ReadWritePaths=${APP_DIR}

[Install]
WantedBy=multi-user.target
UNIT

# ---- nginx vhost (added alongside the existing SHIMBA site) ----
if ss -ltn | awk '{print $4}' | grep -q ":${APP_PORT}$"; then
  echo "WARNING: something is already listening on ${APP_PORT}; pick another APP_PORT." >&2
fi

cat >/etc/nginx/sites-available/techfixunlocker <<NGINX
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name ${SERVER_NAMES};

    client_max_body_size 25m;

    gzip on;
    gzip_comp_level 5;
    gzip_min_length 512;
    gzip_vary on;
    gzip_proxied any;
    gzip_types text/plain text/css application/json application/javascript application/xml image/svg+xml;

    location /assets/ {
        proxy_pass http://127.0.0.1:${APP_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location / {
        proxy_pass http://127.0.0.1:${APP_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 120s;
    }
}
NGINX
ln -sf /etc/nginx/sites-available/techfixunlocker /etc/nginx/sites-enabled/techfixunlocker
nginx -t

systemctl daemon-reload
systemctl enable techfixunlocker >/dev/null
systemctl reload nginx || systemctl restart nginx

echo
echo "Bootstrap complete."
echo "  runtime : $NODE_DIR/bin/node"
echo "  app dir : $APP_DIR/current"
echo "  env file: $ENV_FILE"
echo "  vhost   : $SERVER_NAMES (port 80 default)"
