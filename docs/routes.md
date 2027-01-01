# Routes

All routes are file-based under `src/routes/`. The generated tree is
`src/routeTree.gen.ts`.

## Public routes

| Path | File | Notes |
|---|---|---|
| `/` | `index.tsx` | HomePage; loads services + order stats; default post-login landing |
| `/services` | `services.tsx` | Catalogue; search params category/q/sort |
| `/services/$slug` | `services_.$slug.tsx` | Service detail page + guest order/login modal (`returnTo=/services/<slug>`) |
| `/imei` | `imei.tsx` | IMEI / SN service page |
| `/licenses` | `licenses.tsx` | Licenses & credits page |
| `/rental` | `rental.tsx` | Tool rental page |
| `/support` | `support.tsx` | WhatsApp + ticket form + signed-in support ticket list/replies (`customer-support`) |
| `/icloud-checker` | `icloud-checker.tsx` | Free Find My check UI |
| `/auth` | `auth.tsx` | Auth experience (login, register wizard, forgot/reset, MFA); reads validated `returnTo` |
| `/register` | `register.tsx` | Registration |
| `/forgot-password` | `forgot-password.tsx` | Password reset request |
| `/reset-password` | `reset-password.tsx` | Set new password |
| `/demo` | `demo.tsx` | Interactive demo account; sample orders/wallet/transactions and payment states |
| `/legal/$policy` | `legal.$policy.tsx` | terms/privacy/refund/delivery |
| `/sitemap.xml` | `sitemap[.]xml.tsx` | Sitemap |

## Protected routes (`/_authenticated`)

Guarded by `/_authenticated/route.tsx` (redirects to `/auth` with a validated
`returnTo` if no user).

| Path | File | Notes |
|---|---|---|
| `/dashboard` | `dashboard.tsx` | Customer dashboard (`customer-dashboard`) |
| `/orders` | `orders.tsx` | My Orders with filters/search/detail modal (`customer-orders`) |
| `/wallet` | `wallet.tsx` | Wallet overview + inline `#add-balance` + deposit history/status (`payments/wallet`); no separate `/wallet/add` route |
| `/transactions` | `transactions.tsx` | Wallet ledger: search, All/Credits/Debits tabs, balance-after (`payments/transactions`) |
| `/profile` | `profile.tsx` | Personal info, country/market, language/currency preferences, password change, 2FA (`customer-profile`) |
| `/referral` | `referral.tsx` | Referral |
| `/reseller-api` | `reseller-api.tsx` | Reseller API info |
| `/assistant` | `assistant.tsx` | Assistant |
| `/invoices` | `invoices.tsx` | Invoices |

## Admin routes

| Path | File | Notes |
|---|---|---|
| `/admin` | `admin.tsx` | Layout (Outlet) |
| `/admin/` | `admin.index.tsx` | Console; admin beforeLoad guard |
| `/admin/login` | `admin.login.tsx` | Admin sign-in |
| `/admin/reset-password` | `admin.reset-password.tsx` | Admin password reset |

## API routes

| Path | File | Notes |
|---|---|---|
| `/api/fimipay/webhook` | `api/fimipay/webhook.ts` | Fimi Pay webhook (GET/POST) |

## Root

`__root.tsx`: root route with maintenance loader, head metadata, shell. Wraps
outlet with SessionProvider, MarketProvider, QuickOrderProvider, Header, Footer,
MobileTabBar (except admin and maintenance modes). The AuthSuccessScreen portal
renders into `document.body` above the Radix modal layer.
