# Testing

## Automated tests

Vitest + Testing Library. Config: `vitest.config.ts` (jsdom, setup
`src/test/setup.ts`). Current suite: 10 files / 80 tests.

- `src/test/admin.test.ts`
- `src/test/app-routing.test.tsx`
- `src/test/customer-experience.test.ts` — auth redirect/returnTo validation,
  Add Balance validation, payment status mapping, wallet summary and
  transaction filters.
- `src/test/footer-auth.test.tsx`
- `src/test/marketplace.test.ts`
- `src/components/marketplace/home-page/loading/network/network-quality.test.ts`
- `src/components/marketplace/home-page/loading/PageLoadingProvider.test.tsx`
- `src/components/marketplace/imei-service/imei-service.logic.test.ts`
- `src/components/marketplace/licenses-service/licenses-service.logic.test.ts`
- `src/components/marketplace/rental-service/rental-service.logic.test.ts`

Run: `npx vitest run` (or `npm test`).

## Manual verification

- Typecheck: `npx tsc --noEmit`.
- Build: `npm run build`.
- Scoped lint: `npx eslint <changed files>`; repository-wide `npm run lint` has
  ~19,900 pre-existing issues in legacy files.
- Browser checks at 1440×900, 820×1180 and 390×844 in Microsoft Edge using the
  OpenCode Browse extension (real browser, responsive emulation).
- Customer portal QA evidence: `visual-review/customer/edge-qa/`.
- Flows exercised safely without mutating production data: sign-in success
  overlay (page + service modal), failed login, session restoration, protected
  guard redirect, direct `/profile` returnTo, malicious returnTo blocked,
  service-order modal return, wallet overview, Add Balance unavailable and
  configured (dummy env) states + validation errors, payment states on `/demo`,
  orders filters/search/details/reveal on `/demo`, transactions, profile,
  support.

## Service page verification slugs

`unlocktool-6m`, `unlocktool-12m`, `unlocktool-3m`, `amt-rent-2h`,
`files-tecno`, `network-unlock`.

## Not yet tested

- Real-money Fimi Pay initiation/webhook completion (no live credentials in
  local env; never submit real deposits during QA).
- Real order placement, support-ticket creation and profile/password mutations
  against production Supabase (shared production data kept unchanged).
- Native Safari/Firefox full checks (Edge done; Safari/Firefox unavailable).
