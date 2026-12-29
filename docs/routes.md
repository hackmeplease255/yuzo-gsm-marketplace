# Routes

All routes are file-based under `src/routes/`. The generated tree is
`src/routeTree.gen.ts`.

## Public routes

| Path | File | Notes |
|---|---|---|
| `/` | `index.tsx` | HomePage; loads services + order stats |
| `/services` | `services.tsx` | Catalogue; search params category/q/sort |
| `/services/$slug` | `services_.$slug.tsx` | Service detail page |
| `/support` | `support.tsx` | WhatsApp + ticket form |
| `/icloud-checker` | `icloud-checker.tsx` | Free Find My check UI |
| `/auth` | `auth.tsx` | Login/register/forgot/reset (AuthForm) |
| `/register` | `register.tsx` | Registration |
| `/forgot-password` | `forgot-password.tsx` | Password reset request |
| `/reset-password` | `reset-password.tsx` | Set new password |
| `/demo` | `demo.tsx` | Interactive demo account |
| `/legal/$policy` | `legal.$policy.tsx` | terms/privacy/refund/delivery |
| `/sitemap.xml` | `sitemap[.]xml.tsx` | Sitemap |

## Protected routes (`/_authenticated`)

Guarded by `/_authenticated/route.tsx` (redirects to `/auth` if no user).

| Path | File |
|---|---|
| `/dashboard` | `dashboard.tsx` |
| `/orders` | `orders.tsx` |
| `/wallet` | `wallet.tsx` |
| `/transactions` | `transactions.tsx` |
| `/profile` | `profile.tsx` |
| `/referral` | `referral.tsx` |
| `/reseller-api` | `reseller-api.tsx` |
| `/assistant` | `assistant.tsx` |
| `/invoices` | `invoices.tsx` |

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
MobileTabBar (except admin and maintenance modes).