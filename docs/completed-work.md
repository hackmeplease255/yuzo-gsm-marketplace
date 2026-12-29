# Completed work

## Branding and layout
- Replaced identity with TECHFIX UNLOCKER HUB across UI, logo, favicon, metadata.
- Applied the owner-supplied app icon and stacked lockup (padlock/bolt tile,
  yellow UNLOCKER and HUB pills, Device Repair & Software Solutions tagline)
  across the header, loading overlay, auth screen, mobile tab bar and favicon.
- Merged V2 animated presentation and reference styling.
- Blue pill navigation, richer mobile drawer, compact login/register popup.

## Catalogue and services
- Universal service detail page at `/services/$slug` (see `service-pages.md`).
- Real catalogue data and prices from Supabase.
- Product art with authentic flat brand logos.
- Related services limited to 2 cards.

## Accounts and auth
- Supabase Auth: register, login, forgot/reset password, Google OAuth, MFA.
- Session provider, protected routes, admin auth.

## Orders and wallet
- `placeOrder` flow with wallet charge.
- Order tracking modal, countdown, claims.
- Wallet with Fimi Pay deposits and polling.
- Invoices page.

## Dashboard and account pages
- Dashboard with stats, chart, recent orders.
- Orders page with filters/search.
- Transactions with CSV export.
- Profile, referral, reseller API, assistant.

## Admin console
- Full console: overview, users, orders, services, payments, support, admins,
  maintenance, audit.

## Support
- WhatsApp link, support ticket form, FAQ, iCloud checker.

## Legal
- Terms, privacy, refund, delivery policies (draft, owner review pending).

## Service page specifics
- UnlockTool form: Email + Username with account-registration instruction and
  "Login to order" (not Email + Password).
- Tabs: overview/features/brands with counts.
- Resources note: "Register an account before submit" for licenses.
- Removed extra benefit rows.

## Verification
- Typecheck and production build pass.
- Verified in preview browser at 390/768/1280 px.
- Inspected live reference in Microsoft Edge.