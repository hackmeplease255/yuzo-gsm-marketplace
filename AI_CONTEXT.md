# AI_CONTEXT.md — TECHFIXUNLOCKER HUB Developer Handbook

This file is the single entry point for any AI coding agent or new developer.
Read this first, then open the matching file in `docs/` for detail.

## What this project is

TECHFIXUNLOCKER HUB is a GSM services marketplace web app. Customers buy IMEI/SN
unlocking services, tool licenses/credits, tool rentals and software/firmware files.
They pay from a wallet funded through Fimi Pay. Staff manage everything in an
administrator console. A support assistant answers account and catalogue questions.

Brand: `TECHFIXUNLOCKER HUB`. Support WhatsApp: `+255 772 940 535`.
Primary market currency: TZS. Public app origin: `https://techfixunlockerhub.shimbawifi.xyz`.

## Technology stack (summary)

- React 19 + TypeScript 5.8, Vite 8, TanStack Start 1.168 (SSR via Nitro/Cloudflare).
- TanStack Router 1.170 (file-based routes in `src/routes/`), TanStack Query 5.
- Tailwind CSS 4 + Radix UI (`src/components/ui/*`), Framer Motion 14.
- Supabase Auth + Postgres (Lovable Cloud), RLS + row-locked RPC functions.
- Lovable AI gateway (`google/gemini-2.5-flash`) for the assistant.
- Fimi Pay for wallet deposits. WhatsApp for support.
- Vitest + Testing Library for tests.

Full detail: `docs/tech-stack.md`.

## Repository layout (summary)

```
src/
  routes/            TanStack file routes (public, _authenticated, admin, api)
  components/
    marketplace/     feature UI (home-page, customer-dashboard, customer-orders,
                     customer-profile, customer-support, payments/ modular
                     wallet & payment center, login/ + auth-experience/,
                     other-features, service-pages)
    admin/           administrator console UI
    ui/              shadcn/Radix primitives
  lib/               server functions, helpers, marketplace logic
  integrations/      Supabase client + generated types (do not edit generated)
  hooks/             shared hooks
  styles.css         design tokens
  admin.css          admin console styles
public/              brands/, flags/, robots.txt, favicon
supabase/            config.toml only (no local migrations)
drizzle/             schema.ts (auto-generated, blank)
deploy/              VPS scripts, PM2 config, admin SQL helpers
docs/                this handbook
```

Full detail: `docs/folder-structure.md`.

## Routes (summary)

Public: `/`, `/services`, `/services/$slug`, `/imei`, `/licenses`, `/rental`,
`/support`, `/icloud-checker`, `/auth`, `/register`, `/forgot-password`,
`/reset-password`, `/demo`, `/legal/$policy`, `/sitemap.xml`.

Protected (`/_authenticated`): `/dashboard`, `/orders`, `/wallet`, `/transactions`,
`/profile`, `/referral`, `/reseller-api`, `/assistant`, `/invoices`.

Admin: `/admin/login`, `/admin/reset-password`, `/admin` (console).
API: `/api/fimipay/webhook`.

Full detail: `docs/routes.md`.

## Data and security model (summary)

- All catalogue and account reads go through TanStack Query options + server
  functions in `src/lib/*.functions.ts`.
- Wallet writes and order transitions use authenticated, row-locked PostgreSQL RPC
  functions (`place_order`, `claim_order`, `admin_set_order_status`,
  `admin_review_deposit`, `confirm_fimipay_deposit`). Direct client edits to
  balances or payment statuses are forbidden.
- Admin authorization is checked in PostgreSQL (`has_role` on `user_roles`),
  not only in the UI. Every admin server function calls `assertAdmin`.
- Secrets (`SUPABASE_SERVICE_ROLE_KEY`, `LOVABLE_API_KEY`, `FIMIPAY_*`) stay
  server-side. Never expose them in browser code.

Full detail: `docs/database.md`, `docs/authentication.md`, `docs/payments-wallet.md`.

## Key conventions for agents

1. Keep all service-page code/styles/data/logic/types inside
   `src/components/marketplace/service-pages/`. Route integration stays minimal
   (`src/routes/services_.$slug.tsx`).
2. Do not add or edit `supabase/migrations/` or `drizzle/`. Ask Lovable.
3. Do not edit files whose header says they are automatically generated.
4. Keep model calls on Lovable's gateway and `LOVABLE_API_KEY` out of browser code.
5. Keep imagery in asset pointer files and semantic visual tokens in `styles.css`.
6. Keep roles separate from editable profiles.
7. Do not rebuild working features. Make focused changes.
8. Run typecheck (`"$FREEBUFF_BUN" x tsc --noEmit`) and build
   (`"$FREEBUFF_BUN" run build`) after code changes.
9. Do not deploy, push or change production data unless the user asks.

Full detail: `docs/development-rules.md`.

## Documentation index

- `docs/architecture.md` — system architecture and data flow
- `docs/tech-stack.md` — technologies and versions
- `docs/folder-structure.md` — folder and file layout
- `docs/routes.md` — every route and its loader
- `docs/database.md` — Supabase tables, RPC functions, RLS
- `docs/authentication.md` — Supabase Auth, sessions, MFA, admin auth
- `docs/payments-wallet.md` — wallet, deposits, Fimi Pay
- `docs/orders.md` — order lifecycle, claims, rentals, countdown
- `docs/dashboard.md` — customer dashboard
- `docs/admin-panel.md` — administrator console
- `docs/ai-assistant.md` — support assistant
- `docs/service-pages.md` — universal service detail page
- `docs/animations.md` — motion and visual system
- `docs/deployment.md` — build, hosting, VPS
- `docs/testing.md` — tests and verification
- `docs/completed-work.md` — finished work log
- `docs/unfinished-tasks.md` — open tasks
- `docs/known-issues.md` — known issues and limits
- `docs/development-rules.md` — rules for agents

## Current work state

The customer portal (UnlockRapide-style auth experience, post-login landing on
`/`, wallet overview + inline Add Balance, payment states, transaction ledger,
orders with details modal, profile, support) is complete and verified in Edge at
1440×900, 820×1180 and 390×844. Orders/tickets details were exercised with
`/demo` sample data and unit tests; live wallet funding remains gated by Fimi Pay
credentials. 3D product-box artwork is not available; authentic flat brand
logos are used instead. See `docs/unfinished-tasks.md` and
`docs/known-issues.md`.