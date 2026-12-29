# Admin panel

Route: `/admin` (layout), `/admin/` (console). Console is `ssr: false`.

## Sections (hash-based navigation)

overview, users, orders, services, payments, support, admins, maintenance, audit.

## Capabilities

- Overview: counts of pending orders, pending deposits, open tickets.
- Users: list accounts with wallet/order stats, grant/revoke admin role.
- Orders: view all orders, set status, reply, claim handling.
- Services: create/edit services (slug, name, category, brand, price, availability,
  delivery time, duration, new/pick/rank flags).
- Payments: review deposits (approve/reject).
- Support: reply to tickets, set status.
- Admins: manage admin roles.
- Maintenance: toggle global maintenance mode with message.
- Audit: view `admin_audit_log` (last 150).

## Authorization

`beforeLoad` on `/admin/` calls `getAdminIdentity()`; non-admins redirect to
`/admin/login`. Every admin server function calls `assertAdmin(context)`, which
checks `has_role(user, 'admin')` in Postgres. RLS enforces writes.

## Data

`getAdminDashboard` (server function) aggregates users, orders, services,
deposits, transactions, tickets, audit log. Refresh invalidates the query.