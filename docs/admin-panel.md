# Administrator console

Routes: `/admin` (layout), `/admin/` (console, hash-based sections), `/admin/login`,
`/admin/reset-password`. The console is `ssr: false`.

## Modular structure

```
src/components/admin/
  layout/       AdminShell, AdminSidebar, AdminTopbar, AdminMobileNavigation, navigation
  components/   AdminButton, AdminCard, AdminTable, AdminModal, AdminBadge, AdminSearch,
                AdminPagination, ConfirmDialog, primitives, ChangePasswordDialog, MaintenanceScreen
  sections/     overview, users, orders, services, payments, refunds, support,
                administrators, branding, maintenance, audit
  forms/        ServiceForm, CustomerProfileForm, SuspendCustomerForm, RefundOrderForm,
                WalletAdjustmentForm, BrandingForm
  hooks/        useAdminSection, useAssetUpload
  types/        shared AdminSectionProps and row types
  styles/       admin.css
  index.ts

src/lib/admin/
  admin.functions.ts    server functions (TanStack Start)
  admin.server.ts       maintenance + public branding readers
  admin.schemas.ts      Zod input validation
  admin.permissions.ts  server-side admin check and capability parsing
```

Storefront routes remain in `src/routes/`. Every admin server function requires an
authenticated session, calls `assertAdmin(context)` (which checks
`public.has_role(auth.uid(), 'admin')`), validates input with Zod and relies on
PostgreSQL RPC/RLS checks for the write itself.

## Sections

- **Dashboard Overview**: KPI cards for customers (new/active/suspended), orders,
  completed revenue, wallet liabilities (not profit), deposits, refunds, support
  tickets and catalogue availability. Charts use real records: orders + completed
  revenue (14 days), deposit activity, customer registrations, order status mix,
  best-selling services. Queues: recent orders, pending deposits, transactions,
  support tickets and audit activity.
- **Customer Management**: search, role/status filters, pagination, profile view
  with order + wallet + suspension history, profile editing, suspend/restore
  (temporary durations or indefinite, reason required), admin protection and role
  grant/revoke.
- **Orders**: filter by status, search, view IMEI/notes/history/rental expiry,
  update status and reply. Rejecting or cancelling an eligible order still
  refunds automatically once. Closed orders are locked.
- **Services & Catalogue**: create/edit all text fields, inline price editor,
  enable/disable, feature/unfeature, category/brand/availability filters,
  pagination, bulk enable/disable/archive, preview, image artwork + brand logo
  upload, archive/restore and guarded permanent deletion.
- **Wallet & Payments**: deposit queue with approve/reject confirmation and
  duplicate-review protection, wallet balances, transaction history.
- **Refund Management**: manual full/partial order refunds with remaining-balance
  cap and idempotency; manual wallet credit/debit with balance check, reason,
  reference and idempotency; refund/adjustment history.
- **Support Tickets**: search/filter, conversation view, reply, status updates.
- **Branding & Settings**: main logo, compact logo, favicon, admin logo and login
  artwork with upload/preview/replace/remove, validated URLs and versioned
  public asset paths.
- **Administrators**: current admins, grant/revoke with self and last-admin
  protection, permission matrix.
- **Maintenance Mode**: toggle, public message, preview; administrators keep access.
- **Audit Logs**: immutable server-written log filtered by area with detail view.

## Database prerequisites

Run `deploy/admin-console.sql` first (existing). Then apply
`deploy/admin-upgrade.sql` in the Supabase SQL Editor. The upgrade is
forward-only and idempotent and adds:

- `services.artwork_url`, `services.brand_logo_url`, `services.archived_at`
- `site_branding` + `get_public_branding()` + `admin_update_branding()`
- `customer_suspensions` + `admin_set_customer_suspension()`
- `admin_update_customer_profile()`
- `wallet_adjustments` + `admin_adjust_wallet()`
- `order_refunds` + `admin_refund_order()`
- `admin_save_service_v2()`, `admin_archive_service()`, `admin_delete_service()`
- `admin_get_capabilities()`
- public `site-assets` storage bucket (2 MB, PNG/JPEG/WebP; admins write only)
- re-declared `admin_set_order_status()` that subtracts partial manual refunds
  from automatic reject/cancel refunds so an order is never over-refunded.
- re-declared `admin_set_role()` with an advisory transaction lock so
  concurrent role changes can never remove the final administrator.

Manual refunds and wallet adjustments use unique idempotency keys; reusing a key
for a different order/amount (or user/direction/amount) is rejected. Asset URLs
must be `http(s)` URLs with a host or single-slash site paths; protocol-relative
(`//host`) and backslash (`/\\host`) forms are rejected in both the Zod schemas
and SQL.

The dashboard probes `admin_get_capabilities()`. Until the upgrade is applied,
existing features keep working and new actions (suspension, profile editing,
manual refunds, wallet corrections, artwork upload, archiving/deletion, branding)
are disabled in the interface with an explicit message; the server also refuses
those calls. No fake success is shown.

**Never run `deploy/default-admin.sql`.** It contains a hard-coded bootstrap
credential and removes other administrator roles.

## Public branding and artwork

The root loader reads public branding through `get_public_branding()`. `Logo`,
the authentication artwork and the favicon use published URLs with bundled
fallbacks. Service cards, category fans, quick order, service detail artwork and
list pages read `artwork_url` / `brand_logo_url` and fall back to bundled brand
assets. `getServices` hides archived services server-side using the same row
filter, so historical orders remain intact.

## Environment variables

Server-side (Vercel/Nitro host, never exposed to browser):

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- Optional existing Fimi Pay server variables used by `src/lib/fimipay.server.ts`

No `SUPABASE_SERVICE_ROLE_KEY` is required for the new functions: actions run
through authenticated security-definer RPCs and admin-only storage RLS. Never
place a service-role key in `VITE_*` variables or client code.

## Notes

- The console still uses hash section routing (`#users`, `#refunds`, etc.) with
  TanStack file routes unchanged.
- `deploy/admin-upgrade.sql` was applied to the production Supabase project
  (`kzifkvyyicinmmwswgvu`) on 2026-12-30 after explicit owner authorization.
  Nothing was pushed to git or deployed from this workspace.
- Post-migration verification: 4/4 new tables have RLS enabled, the public
  `site-assets` bucket exists with 3 admin-only storage policies, and all 12
  new/re-declared RPCs are `security definer` with `search_path = public`,
  authenticated execute, and no anonymous execute for admin actions.

## Console UI notes (2026-12-31)

- Modals, confirmation dialogs and the maintenance customer preview render
  through `createPortal` into `.adm-root` so their fixed overlays cover the full
  viewport instead of the animated section container. The section fade-in is
  opacity-only for the same reason.
- Tables keep a minimum width and scroll inside `.adm-table-wrap` on narrow
  screens; page-level horizontal overflow is avoided at desktop, tablet
  (820px) and mobile (390px). The permission matrix uses its own compact width.
- At mobile widths, filter selects wrap into a two-column row under a
  full-width search field, and the maintenance status chip keeps its full
  label (the compact icon-only chip style applies only to the topbar).
- Branding form clears stale validation errors when the URL is edited or
  changes are discarded.
- Verified with `npx tsc --noEmit`, `npx vitest run` (9 files, 70 tests) and
  `npm run build`. Screenshots are stored in `visual-review/admin-redesign/`
  (`adm-*-desktop-1440.jpg`, `adm-*-tablet-820.jpg`, `adm-*-mobile-390.jpg`).
