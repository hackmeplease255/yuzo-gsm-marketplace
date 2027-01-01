# Dashboard

Route: `/_authenticated/dashboard`. Component: `DashboardView`
(`src/components/marketplace/customer-dashboard/DashboardView.tsx`).
`src/components/marketplace/dashboard/dashboard-view.tsx` is a compatibility
re-export; `customer-dashboard/index.ts` is the module barrel.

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

## Navigation

The dashboard is reached from the header account menu/account sidebar. After
sign-in customers land on the marketplace `/` by default; profile, dashboard,
wallet, orders, transactions and support are reachable from account navigation.

## Demo

`/demo` route renders the same views with `demo=true` and sample data.
