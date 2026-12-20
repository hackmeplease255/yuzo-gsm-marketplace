#!/bin/sh
set -eu

# Load server-only secrets and Supabase values managed on this VPS.
if [ -r /etc/techfixunlocker.env ]; then
  set -a
  . /etc/techfixunlocker.env
  set +a
fi

export NODE_ENV="${NODE_ENV:-production}"
export HOST="${HOST:-127.0.0.1}"
export PORT="${PORT:-3000}"

exec /opt/node22/bin/node /opt/techfixunlocker/current/server/index.mjs