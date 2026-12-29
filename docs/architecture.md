# Architecture

## Overview

TECHFIX UNLOCKER HUB is a TanStack Start SSR app. The browser and the server
share one React tree. Data flows through TanStack Query options and server
functions. Database access goes through Supabase (Postgres + Auth). Wallet and
order writes use row-locked PostgreSQL RPC functions.

## Layers

1. Routes (`src/routes/`): file-based TanStack Router. Each route declares a
   loader, head metadata, component, error and not-found components.
2. Components (`src/components/`): reusable UI. `marketplace/` holds feature UI,
   `admin/` holds the console, `ui/` holds Radix/shadcn primitives.
3. Server functions (`src/lib/*.functions.ts`): `createServerFn` handlers that
   run on the server. They use Supabase clients and RPC calls.
4. Integrations (`src/integrations/supabase/`): browser/server Supabase clients
   and generated database types.
5. Database: Supabase Postgres with RLS and RPC functions.

## Data flow

- Catalogue: `servicesQuery` -> `getServices()` server function -> public Supabase
  client -> `services` table (ordered by created_at, name).
- Order stats: `orderStatsQuery` -> `getOrderStats()` -> service-role or public
  client -> aggregate `orders` counts.
- Account: `accountQuery` -> `getAccount()` (auth middleware) -> profile, wallet,
  orders, transactions, deposits, tickets, roles.
- Place order: `placeOrder` server function -> `place_order` RPC -> charges wallet,
  creates order row, writes history.
- Admin: `getAdminDashboard` -> `admin_list_users` RPC + table reads -> console.
- Deposits: `startFimipayDeposit` -> `deposit_requests` insert + Fimi Pay order ->
  polling `checkFimipayDeposit` -> `confirm_fimipay_deposit` RPC credits wallet.

## Request lifecycle

`src/server.ts` handles every request. `src/start.ts` installs middleware:
error middleware, maintenance middleware (GET/HEAD only, bypasses admin/API/static),
CSRF middleware (server functions), and Supabase auth attacher (function middleware).

## State management

- Server state: TanStack Query with query options in `src/lib/queries.ts`.
- Client state: React `useState`/`useContext`. Session via `SessionProvider`.
- Market (currency) via `MarketProvider` with localStorage.
- Maintenance state read on the server and cached in root loader.

## Auth boundary

- Public routes: no auth.
- `/_authenticated`: `beforeLoad` calls `supabase.auth.getUser()` and redirects
  to `/auth` if no user.
- `/admin`: `beforeLoad` calls `getAdminIdentity()` and redirects to
  `/admin/login` unless admin.
- Server functions use `requireSupabaseAuth` middleware to validate the bearer token.

## Rendering

SSR is enabled. The root route (`__root.tsx`) wraps the outlet with providers.
Admin routes use `ssr: false` and own their full-screen layout. Maintenance mode
returns a 503 HTML page from middleware for non-admin GET requests.