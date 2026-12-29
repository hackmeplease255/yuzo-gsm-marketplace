# Database (Supabase)

Project id: `apqphlkjjknlenqtyxjc` (see `supabase/config.toml`). Schema is managed
by Lovable; do not edit `supabase/migrations/` or `drizzle/`. Types are generated
into `src/integrations/supabase/types.ts`.

## Tables

### `services`
Catalogue rows. Columns: `id`, `slug`, `name`, `brand`, `category`, `description`,
`price`, `delivery_time`, `duration_hours`, `available`, `requires_imei`,
`is_new`, `is_pick`, `rank`, `created_at`.

Categories used: `imei`, `licenses`, `rental`, `files`.

### `profiles`
One row per auth user. Columns: `id` (auth user id), `display_name`,
`username`, `phone`, `avatar_url`, `language`, `currency`, `referral_code`,
`referred_by`, `created_at`, `updated_at`.

### `wallets`
One row per user. Columns: `user_id`, `available`, `locked`, `total_deposits`,
`total_spent`.

### `orders`
Columns: `id`, `order_no`, `user_id`, `service_id`, `service_name`, `category`,
`amount`, `status`, `imei`, `note`, `admin_reply`, `expires_at`, `history`,
`created_at`, `updated_at`. FK: `service_id` -> `services.id`.

Status values: `pending`, `processing`, `success`, `rejected`, `cancelled`, `claim`,
`refunded`.

### `wallet_transactions`
Columns: `id`, `user_id`, `kind`, `amount`, `description`, `order_id`,
`created_at`.

### `deposit_requests`
Columns: `id`, `user_id`, `amount`, `method`, `reference`, `status`,
`reviewed_at`, `created_at`.

### `support_tickets`
Columns: `id`, `user_id`, `subject`, `message`, `order_no`, `status`, `admin_reply`,
`created_at`, `updated_at`.

### `user_roles`
Columns: `id`, `user_id`, `role` (`admin` | `user`). Used by `has_role`.

### `admin_audit_log`
Columns: `id`, `actor_id`, `actor_email`, `action`, `target_type`, `target_id`,
`summary`, `details`, `created_at`.

## Views

- `referral_stats`: `user_id`, `invited`.

## RPC functions (PostgreSQL)

Customer:
- `place_order(_service_id, _imei, _note)` -> order id. Charges wallet, creates
  order, writes history.
- `claim_order(_order_id, _reason)` -> void.

Admin:
- `has_role(_user_id, _role)` -> boolean.
- `admin_list_users()` -> user rows (used by admin dashboard).
- `admin_set_service_price(_service_id, _price, _available)`.
- `admin_save_service(...)` (create/update service).
- `admin_set_order_status(_order_id, _status, _reply)`.
- `admin_update_ticket(_id, _status, _reply)`.
- `admin_set_role(_user_id, _role, _grant)`.
- `admin_set_maintenance(_enabled, _message)`.
- `admin_review_deposit(_id, _approve)`.

Payments:
- `confirm_fimipay_deposit(_order_id, _amount)` -> boolean (idempotent credit).
- `get_maintenance_status()` (public).

## Row-level security

RLS restricts each user to their own rows. Admin operations require
`has_role(user, 'admin')`. Wallet balance changes happen only inside RPC
functions, never via direct client updates. The service-role key is used only on
the server for aggregates and admin reads.