# Payments and wallet

## Wallet

- One `wallets` row per user: `available`, `locked`, `total_deposits`,
  `total_spent`.
- Displayed in TZS via `money()` in `src/lib/marketplace.ts`.
- Multi-market display conversion in `src/lib/markets.ts` (12 African markets),
  display only. Orders are always charged in TZS.

## Customer wallet experience

Modular UI lives in `src/components/marketplace/payments/`:

- `wallet/WalletView.tsx` — `/wallet` overview: available balance, pending
  deposits (amount + request count), total deposits, total spending, Quick Add
  Balance (`#add-balance`), Transaction history shortcut, deposit history rows,
  payment status panel (`#payment-status`) and recent wallet activity.
- `wallet/walletSummary.ts` — derives pending/total deposit, spending and
  trackable pending-deposit figures from real account data.
- `add-funds/AddFundsForm.tsx` + `amount.ts` — inline Add Balance form on
  `/wallet#add-balance` (no separate route). Amount entry with TZS presets
  (`5,000`–`250,000`; minimum `1,000 TZS`, max `10,000,000 TZS`), currency
  display, method picker, TZ mobile-money phone validation (`0712 345 678` /
  `+255 712 345 678`), payment summary (available balance, amount, balance
  after, TECHFIX fee 0, total to pay) and "Continue to payment".
- `payment-methods/methods.ts` + `PaymentMethodPicker.tsx` — renders only
  methods returned as available by `getWalletFundingOptions`.
- `payment-status/paymentStatus.ts` + `PaymentStatusPanel.tsx` — maps real
  deposit/provider state to waiting, processing, success, failed, cancelled and
  verification-required screens (tone, label, guidance, retry/next actions).
- `transactions/TransactionList.tsx` + `transactionFilters.ts` — ledger list
  with references, dates, directions, amounts and balance-after (table mode on
  `/transactions`); categories cover deposits, order payments, refunds and
  manual adjustments.
- `hooks/useWalletFunding.ts` + `useDepositPolling.ts` — reads funding options
  and polls pending Fimi Pay deposits.
- `components/StatusPill.tsx` + `format.ts`, `types/index.ts`,
  `styles/payments.css`, `transactions/styles/transactions.css`.
- `payments/index.ts` is the public barrel. `payments/wallet-view.tsx` remains a
  compatibility re-export for older imports.

## Funding availability

`getWalletFundingOptions` (`src/lib/fimipay.functions.ts`) returns
`{ provider: "fimipay", configured, maintenance, maintenanceMessage, methods }`.
`methods` is populated only when `fimipayConfigured()` is true and maintenance
mode is not enabled; otherwise the list is empty and the wallet renders the
truthful unavailable state (with maintenance/error message and WhatsApp support
link) instead of a fake form.

Configured methods come from `FIMIPAY_METHODS`: M-Pesa, Tigo Pesa / Mixx by Yas,
Airtel Money, HaloPesa, Bank transfer and Card. Mobile-money methods show the
phone field; bank transfer and card do not. TECHFIX adds no deposit fee; Fimi
Pay may charge its own fee at checkout.

## Deposits (Fimi Pay)

Flow via the wallet components above and `src/lib/fimipay.functions.ts` /
`fimipay.server.ts`:

1. Customer picks amount, method and (for mobile money) phone.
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
If not configured, deposits are disabled and the UI says so. No wallet credit
happens from the button click, return URL or client state; only verified
provider reconciliation credits funds, and duplicate webhook/credit is guarded
by the row-locked RPC and deposit status checks.

## Transactions page

`/transactions` (`src/routes/_authenticated/transactions.tsx`) uses
`TransactionList` in ledger mode with search, All / Credits / Debits tabs with
counts, and Date / Amount / Balance-after columns derived from the real
wallet balance. "Balance after" stays accurate while filters or search are
active.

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
