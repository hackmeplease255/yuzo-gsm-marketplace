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
- Transactions ledger with search and All/Credits/Debits filters.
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

## Customer portal (UnlockRapide-style experience)
- Modular customer auth flow in `login/auth-experience/`: login, registration
  wizard, MFA, Google OAuth, modal dialog, success overlay.
- Full-screen "Signed in successfully" confirmation (navy gradient, gold ring
  check glow, real name, masked email, progress animation) shown only on
  explicit successful auth; portaled to `document.body` so it covers the Radix
  modal layer; auto-transitions after 2.6 s.
- Safe post-login redirect: default `/` marketplace landing; validated
  `returnTo` for protected routes and service-page order login; OAuth intent
  stored in sessionStorage with TTL; open redirects blocked.
- Modular wallet/payment center: overview cards, pending/total deposits,
  spending, Quick Add Balance, inline Add Balance with presets and validation,
  configured-method-only picker, payment summary, real payment status states
  (waiting, processing, success, failed, cancelled, verification required),
  deposit history, wallet activity and transaction ledger.
- My Orders: status filter pills with counts, search, order details modal with
  masked IMEI/submitted values and Reveal/Hide, timeline, admin reply, claims,
  rental expiry.
- Profile: personal info, read-only country/market, language/currency
  preferences, password change, 2FA. Support: WhatsApp, ticket form, ticket
  history with statuses and administrator replies.
- Compatibility re-exports preserved in `dashboard/`, `orders/` and
  `payments/wallet-view.tsx`; service-page auth modal return flow fixed.

## Verification
- Typecheck (`npx tsc --noEmit`) and production build (`npm run build`) pass.
- Vitest: 10 files / 80 tests pass (includes `customer-experience.test.ts`
  covering redirect safety, Add Balance validation, payment states, wallet
  summary and transaction filters).
- Edge browser QA at 1440×900, 820×1180 and 390×844: login success overlay
  (page + service modal), post-login landing, dashboard, wallet overview,
  Add Balance states (unavailable + configured dummy env, validation errors),
  payment processing/success/failed/cancelled/verification states, My Orders
  (empty, demo filters, details modal, reveal), transactions, profile, support,
  session restoration, failed login, malicious `returnTo`, guard redirects,
  direct `/profile`, service-order return. Screenshots in
  `visual-review/customer/edge-qa/`.
- Scoped ESLint clean on new/changed customer-portal modules and routes.
- Inspected live reference in Microsoft Edge.