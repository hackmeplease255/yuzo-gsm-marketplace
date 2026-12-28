# Technology stack

## Frontend

- React 19.2 (`react`, `react-dom`)
- TypeScript 5.8
- Vite 8.1
- TanStack Router 1.170, TanStack Start 1.168
- TanStack Query 5.101
- Tailwind CSS 4.3 + `@tailwindcss/vite`
- Radix UI (full set, see `package.json`)
- Framer Motion 14.14
- Lucide React 0.575 (icons)
- React Hook Form 7.71 + Zod 4.6
- Recharts 2.15
- Sonner 2.0 (toasts)

## Backend / data

- Supabase (`@supabase/supabase-js` 2.120)
- Postgres via Supabase (Lovable Cloud)
- Lovable Cloud auth (`@lovable.dev/cloud-auth-js` 1.3)
- Nitro 3.0 (server runtime, Cloudflare target)

## Integrations

- Lovable AI gateway: `https://ai.gateway.lovable.dev/v1/chat/completions`,
  model `google/gemini-2.5-flash`, key `LOVABLE_API_KEY`.
- Fimi Pay Merchant API v1: `https://fimipay.com/api/v1`.
- WhatsApp: `https://wa.me/255772940535`.

## Tooling

- ESLint 9, Prettier 3.7, Vitest 4.1, Testing Library
- Bun (used as runtime in this environment via `$FREEBUFF_BUN`)
- PM2 on VPS (see `deploy/techfix-ecosystem.config.cjs`)

## Environment variables

Client (VITE_*) and server:
- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (and VITE_ variants)
- `SUPABASE_SERVICE_ROLE_KEY` (server only)
- `LOVABLE_API_KEY` (server only)
- `FIMIPAY_SECRET_KEY` / `FIMIPAY_API_KEY` (server only)
- `FIMIPAY_WEBHOOK_SECRET` (server only)
- `PUBLIC_SITE_URL`, `VITE_APP_ORIGIN`
- `LOVABLE_DB_MIGRATION_URL` (drizzle, optional)

Never commit secret values. `.env` is gitignored.