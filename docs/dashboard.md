# Dashboard

Route: `/_authenticated/dashboard`. Component: `DashboardView`
(`src/components/marketplace/dashboard/dashboard-view.tsx`).

## Content

- Welcome message: "Welcome back, {name}."
- Available balance (animated counter), locked balance, total deposits,
  success rate.
- 14-day activity chart (Recharts AreaChart).
- Recent orders (up to 6) with status tabs.
- Success rate panel with segments.
- Movements (up to 4 transactions).
- Promo cards: referral invite, reseller API.

## Data

Loaded via `accountQuery` + `servicesQuery`. Wallet, orders, transactions,
profile from account; services for product art.

## Demo

`/demo` route renders the same views with `demo=true` and sample data.