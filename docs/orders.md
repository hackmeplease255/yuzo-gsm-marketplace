# Orders

## Customer order pages

Modular UI lives in `src/components/marketplace/customer-orders/`:

- `OrdersView.tsx` — My Orders list, search/filter controls, order rows,
  order-details modal (`OrderTracking`), `RentalCountdown`, `OrderRow`, `Status`.
- `orderFilters.ts` — status filter model, search/filter/sort helpers, filter
  counts, order history parser, secure-value masking.
- `index.ts` — barrel. `src/components/marketplace/orders/orders-view.tsx` and
  `orders/index.ts` remain compatibility re-exports for existing imports.

### My Orders (`/orders`)

- Status filter pills with counts: All, Pending, Processing, Completed,
  Rejected, Cancelled, Refunded, Under claim.
- Search by reference, service, status, payment method and date; results sorted
  newest first.
- Empty state ("No orders yet.") when the customer has no orders.
- Order details modal shows: order reference, date, amount, payment method,
  rental duration/expiry where applicable, status, submitted details (IMEI,
  serial or account fields) masked behind a Reveal/Hide toggle, order timeline
  (placed + history entries), administrator response, claim form, WhatsApp
  support link, rent-again/my-orders/close actions.

## Lifecycle

1. Customer submits order on `/services/$slug` (or via service page form).
   License orders pack `Email: ... | Username: ...` into the `note` field.
2. `placeOrder` server function calls `place_order` RPC, which charges the
   wallet and creates the order with status `pending`.
3. Admin sets status via `admin_set_order_status` (pending/processing/success/
   rejected/cancelled) with an optional reply. History is appended in Postgres.
4. Rejected/cancelled orders refund the amount to the wallet.

## Status values

`pending` (Waiting), `processing` (In progress), `success` (Success),
`claim` (Under claim), `refunded` (Refunded), `rejected` (Rejected),
`cancelled` (Cancelled). Labels in `statusLabel()` (`src/lib/marketplace.ts`).

## Claims

Customer opens a claim from the order tracking modal (`Open a claim`), providing
a reason (min 5 chars). `claimOrder` server function calls `claim_order` RPC.
Status becomes `claim`.

## Rentals

- Rental services have `duration_hours` and an `expires_at` timestamp on the
  order.
- `RentalCountdown` (`src/components/marketplace/customer-orders/OrdersView.tsx`)
  updates every second.
- `countdown()` helper in `src/lib/marketplace.ts`.
- "Rent again" link shown when rental ended and status allows.

## Order tracking modal

`OrderTracking` component: order details, 24-hour recent orders grouping, live
countdown, processing history, admin reply, claim form, WhatsApp support link,
Rent again / My orders / Close buttons.

## Invoices

`/invoices` generates `INV-XXXXXX` invoice numbers per paid order, printable.
