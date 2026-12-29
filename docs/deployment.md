# Deployment

## Build

- `bun run dev` (Vite dev server).
- `bun run build` (production build via Nitro).
- `bun run preview` (preview built app).
- Typecheck: `bun x tsc --noEmit`.
- Tests: `bun run test` (Vitest).

## Hosting

- Lovable Cloud (Cloudflare Workers via Nitro). `vite.config.ts` uses
  `@lovable.dev/vite-tanstack-config`.
- Server entry: `src/server.ts` (SSR error wrapper).
- Nitro target defaults to Cloudflare.

## VPS (self-hosted)

`deploy/` contains:
- `setup-vps.sh`, `activate.sh`, `deploy.ps1`
- `techfix-start.sh`, `techfix-ecosystem.config.cjs` (PM2, port 3000)
- `admin-console.sql`, `default-admin.sql`, `fimipay-confirm-deposit.sql`

PM2 app name: `techfixunlocker`, cwd `/opt/techfixunlocker/current`,
script `/opt/techfixunlocker/start.sh`.

## Environment

Set env vars on the host (Lovable Cloud secrets or VPS env). Never commit
secrets. `.env` is gitignored.

## Maintenance mode

Global maintenance switch stored in Postgres (`get_maintenance_status` /
`admin_set_maintenance`). When enabled, non-admin GET requests get a 503 HTML
page from middleware. Admin routes bypass.