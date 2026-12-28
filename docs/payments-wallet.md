# Payments and wallet

## Wallet

- One `wallets` row per user: `available`, `locked`, `total_deposits`,
  `total_spent`.
- Displayed in TZS via `money()` in `src/lib/marketplace.ts`.
- Multi-market display conversion in `src/lib/markets.ts` (12 African markets),
  display only. Orders are always charged in TZS.

## Deposits (Fimi Pay)

Flow in `src/components/marketplace/payments/wallet-view.tsx` and
`src/lib/fimipay.functions.ts` / `fimipay.server.ts`:

1. Customer picks amount, method, phone. Presets: 1000..100000 TZS.
2. `startFimipayDeposit` validates input, inserts a `deposit_requests` row
   (status pending, reference = deposit id), creates a Fimi Pay order.
3. Mobile methods send a phone prompt; bank/card return a gateway URL.
4. Client polls `checkFimipayDeposit` every 4s for pending Fimi Pay deposits.
5. `reconcileFimipayOrder` asks Fimi Pay for real status, verifies amount and
   currency (TZS), then calls `confirm_fimipay_deposit` RPC to credit the wallet
   once.
6. Webhook `/api/fimipay/webhook` verifies `X-Fimipay-Signature` (HMAC-SHA256)
   and triggers reconcile for paid/failed notices.

Fimi Pay is gated by `fimipayConfigured()` (needs secret key + service role key).
If not configured, deposits are disabled.

## Manual deposits

The support/FAQ text mentions submitting a payment reference for manual
verification. The wallet UI is Fimi-Pay-driven; manual reference flow is not in
the current code (see known issues).

## Safety rules

- Wallet writes only through RPC functions (`place_order`, `confirm_fimipay_deposit`,
  `admin_review_deposit`).
- Direct client updates to `wallets` are forbidden.
- No payment is claimed complete without Fimi Pay confirmation.
- Fimi Pay integration is deferred by the owner until API setup is requested.