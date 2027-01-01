-- =====================================================================
-- TECHFIXUNLOCKER HUB - Administrator console upgrade (forward-only)
--
-- Run AFTER deploy/admin-console.sql in Supabase Dashboard -> SQL Editor.
-- Idempotent: safe to run again. DO NOT run deploy/default-admin.sql.
--
-- Adds:
--   * services.artwork_url, services.brand_logo_url, services.archived_at
--   * site_branding singleton + public.get_public_branding()
--   * customer_suspensions history + admin_set_customer_suspension()
--   * admin_update_customer_profile()
--   * wallet_adjustments ledger + admin_adjust_wallet()
--   * order_refunds ledger + admin_refund_order()
--   * admin_save_service_v2(), admin_archive_service(), admin_delete_service()
--   * admin_update_branding(), admin_get_capabilities()
--   * storage bucket "site-assets" with admin-only writes, public reads
--
-- Existing automatic refund logic is preserved. admin_set_order_status()
-- is re-declared below so reject/cancel refunds only the unpaid remainder
-- after any earlier manual partial refund. Manual refunds are blocked for
-- already closed orders. admin_set_role() is re-declared with an advisory
-- lock so concurrent changes can never remove the final administrator.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Catalogue extensions
-- ---------------------------------------------------------------------
alter table public.services add column if not exists artwork_url text not null default '';
alter table public.services add column if not exists brand_logo_url text not null default '';
alter table public.services add column if not exists archived_at timestamptz;

create index if not exists services_archived_idx on public.services (archived_at);

-- ---------------------------------------------------------------------
-- 2. Website branding
-- ---------------------------------------------------------------------
create table if not exists public.site_branding (
  id smallint primary key default 1 check (id = 1),
  logo_url text not null default '',
  compact_logo_url text not null default '',
  favicon_url text not null default '',
  admin_logo_url text not null default '',
  auth_artwork_url text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

insert into public.site_branding (id) values (1) on conflict (id) do nothing;

alter table public.site_branding enable row level security;
revoke all on table public.site_branding from public, anon, authenticated;
grant all on table public.site_branding to service_role;
grant select on table public.site_branding to authenticated;

drop policy if exists "admins read branding" on public.site_branding;
create policy "admins read branding" on public.site_branding
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

create or replace function public.get_public_branding()
returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'logo_url', coalesce(b.logo_url, ''),
    'compact_logo_url', coalesce(b.compact_logo_url, ''),
    'favicon_url', coalesce(b.favicon_url, ''),
    'auth_artwork_url', coalesce(b.auth_artwork_url, '')
  )
  from (select 1) as one
  left join public.site_branding b on b.id = 1
$$;

revoke all on function public.get_public_branding() from public;
grant execute on function public.get_public_branding() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- 3. Public asset bucket (admins write, public reads)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-assets', 'site-assets', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 2097152,
      allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

drop policy if exists "site_assets_admin_insert" on storage.objects;
create policy "site_assets_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-assets' and public.has_role(auth.uid(), 'admin'));

drop policy if exists "site_assets_admin_update" on storage.objects;
create policy "site_assets_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'site-assets' and public.has_role(auth.uid(), 'admin'))
  with check (bucket_id = 'site-assets' and public.has_role(auth.uid(), 'admin'));

drop policy if exists "site_assets_admin_delete" on storage.objects;
create policy "site_assets_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-assets' and public.has_role(auth.uid(), 'admin'));

-- ---------------------------------------------------------------------
-- 4. Customer suspension history & account administration
-- ---------------------------------------------------------------------
create table if not exists public.customer_suspensions (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  admin_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('suspended', 'restored')),
  reason text not null default '',
  suspended_until timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists customer_suspensions_user_idx
  on public.customer_suspensions (user_id, created_at desc);

alter table public.customer_suspensions enable row level security;
revoke all on table public.customer_suspensions from public, anon, authenticated;
grant all on table public.customer_suspensions to service_role;
grant select on table public.customer_suspensions to authenticated;

drop policy if exists "admins read suspensions" on public.customer_suspensions;
create policy "admins read suspensions" on public.customer_suspensions
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

create or replace function public.admin_update_customer_profile(
  _user_id uuid,
  _display_name text,
  _username text,
  _phone text
) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
  v_name text := left(trim(coalesce(_display_name, '')), 80);
  v_username text := lower(left(trim(coalesce(_username, '')), 40));
  v_phone text := left(trim(coalesce(_phone, '')), 30);
  prev public.profiles;
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  if not exists (select 1 from auth.users where id = _user_id) then
    raise exception 'Customer account not found';
  end if;
  if v_username <> '' and v_username !~ '^[a-z0-9._-]{3,40}$' then
    raise exception 'Username must be 3-40 characters using letters, numbers, dots, dashes or underscores';
  end if;
  if v_phone <> '' and v_phone !~ '^[0-9+() -]{5,30}$' then
    raise exception 'Enter a valid phone number';
  end if;
  if v_name = '' and v_username = '' then
    raise exception 'Enter a display name or username';
  end if;

  select * into prev from public.profiles where id = _user_id for update;
  if not found then
    raise exception 'Customer profile not found';
  end if;

  update public.profiles
    set display_name = nullif(v_name, ''),
        username = nullif(v_username, ''),
        phone = nullif(v_phone, ''),
        updated_at = now()
    where id = _user_id;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    uid, v_email, 'customer.profile.update', 'user', _user_id::text,
    format('Updated customer profile for %s', coalesce(nullif(v_name, ''), v_username, _user_id::text)),
    jsonb_build_object(
      'old_display_name', coalesce(prev.display_name, ''),
      'new_display_name', v_name,
      'old_username', coalesce(prev.username, ''),
      'new_username', v_username,
      'old_phone', coalesce(prev.phone, ''),
      'new_phone', v_phone
    )
  );
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.admin_update_customer_profile(uuid, text, text, text) from public, anon;
grant execute on function public.admin_update_customer_profile(uuid, text, text, text) to authenticated;

create or replace function public.admin_set_customer_suspension(
  _user_id uuid,
  _suspend boolean,
  _until timestamptz default null,
  _reason text default ''
) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
  v_reason text := left(trim(coalesce(_reason, '')), 500);
  target_email text := '';
  until_at timestamptz := null;
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  if _user_id = uid then
    raise exception 'You cannot suspend your own administrator account';
  end if;
  select coalesce(email, '') into target_email from auth.users where id = _user_id;
  if not found then
    raise exception 'Customer account not found';
  end if;
  if exists (select 1 from public.user_roles where user_id = _user_id and role = 'admin') then
    raise exception 'Administrator accounts cannot be suspended. Revoke administrator access first.';
  end if;

  if coalesce(_suspend, false) then
    if length(v_reason) < 3 then
      raise exception 'Enter a suspension reason (at least 3 characters)';
    end if;
    if _until is not null and _until <= now() then
      raise exception 'Suspension end time must be in the future';
    end if;
    until_at := coalesce(_until, timestamptz '2099-12-31 23:59:59+00');
    update auth.users set banned_until = until_at where id = _user_id;
    insert into public.customer_suspensions (user_id, admin_id, action, reason, suspended_until)
    values (_user_id, uid, 'suspended', v_reason, until_at);
    insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
    values (
      uid, v_email, 'customer.suspend', 'user', _user_id::text,
      format('Suspended customer %s until %s', coalesce(nullif(target_email, ''), _user_id::text), until_at),
      jsonb_build_object('reason', v_reason, 'suspended_until', until_at)
    );
  else
    update auth.users set banned_until = null where id = _user_id;
    insert into public.customer_suspensions (user_id, admin_id, action, reason, suspended_until)
    values (_user_id, uid, 'restored', coalesce(nullif(v_reason, ''), 'Account restored'), null);
    insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
    values (
      uid, v_email, 'customer.restore', 'user', _user_id::text,
      format('Restored customer %s', coalesce(nullif(target_email, ''), _user_id::text)),
      jsonb_build_object('reason', v_reason)
    );
  end if;

  return jsonb_build_object('ok', true, 'suspended', coalesce(_suspend, false), 'suspended_until', until_at);
end $$;

revoke all on function public.admin_set_customer_suspension(uuid, boolean, timestamptz, text) from public, anon;
grant execute on function public.admin_set_customer_suspension(uuid, boolean, timestamptz, text) to authenticated;

-- ---------------------------------------------------------------------
-- 5. Manual wallet adjustments (atomic, ledgered, idempotent)
-- ---------------------------------------------------------------------
create table if not exists public.wallet_adjustments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  admin_id uuid references auth.users(id) on delete set null,
  direction text not null check (direction in ('credit', 'debit')),
  amount numeric not null check (amount > 0),
  reason text not null,
  reference text not null default '',
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists wallet_adjustments_user_idx
  on public.wallet_adjustments (user_id, created_at desc);

alter table public.wallet_adjustments enable row level security;
revoke all on table public.wallet_adjustments from public, anon, authenticated;
grant all on table public.wallet_adjustments to service_role;
grant select on table public.wallet_adjustments to authenticated;

drop policy if exists "admins read wallet adjustments" on public.wallet_adjustments;
create policy "admins read wallet adjustments" on public.wallet_adjustments
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

create or replace function public.admin_adjust_wallet(
  _user_id uuid,
  _direction text,
  _amount numeric,
  _reason text,
  _reference text default '',
  _idempotency_key text default null
) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
  v_direction text := lower(trim(coalesce(_direction, '')));
  v_reason text := left(trim(coalesce(_reason, '')), 300);
  v_ref text := left(trim(coalesce(_reference, '')), 120);
  v_key text := coalesce(nullif(trim(_idempotency_key), ''), gen_random_uuid()::text);
  adj_id uuid;
  existing public.wallet_adjustments;
  wallet_row public.wallets;
  new_available numeric;
  target_email text := '';
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  if v_direction not in ('credit', 'debit') then
    raise exception 'Choose credit or debit';
  end if;
  if _amount is null or _amount <> round(_amount) or _amount < 1 or _amount > 1000000000 then
    raise exception 'Enter a whole amount greater than 0';
  end if;
  if length(v_reason) < 3 then
    raise exception 'Enter a reason (at least 3 characters)';
  end if;
  if not exists (select 1 from auth.users where id = _user_id) then
    raise exception 'Customer account not found';
  end if;
  select coalesce(email, '') into target_email from auth.users where id = _user_id;

  select * into existing from public.wallet_adjustments where idempotency_key = v_key;
  if found then
    if existing.user_id <> _user_id
       or existing.direction <> v_direction
       or existing.amount <> _amount then
      raise exception 'This idempotency key was already used for a different wallet adjustment';
    end if;
    return jsonb_build_object('ok', true, 'duplicate', true, 'adjustment_id', existing.id);
  end if;

  insert into public.wallet_adjustments (
    user_id, admin_id, direction, amount, reason, reference, idempotency_key
  ) values (
    _user_id, uid, v_direction, _amount, v_reason, v_ref, v_key
  ) on conflict (idempotency_key) do nothing returning id into adj_id;
  if adj_id is null then
    select * into existing from public.wallet_adjustments where idempotency_key = v_key;
    if not found then
      raise exception 'Unable to record the wallet adjustment. Please try again.';
    end if;
    if existing.user_id <> _user_id
       or existing.direction <> v_direction
       or existing.amount <> _amount then
      raise exception 'This idempotency key was already used for a different wallet adjustment';
    end if;
    return jsonb_build_object('ok', true, 'duplicate', true, 'adjustment_id', existing.id);
  end if;

  select * into wallet_row from public.wallets where user_id = _user_id for update;
  if not found then
    raise exception 'Customer wallet not found';
  end if;
  if v_direction = 'debit' and wallet_row.available < _amount then
    raise exception 'Debit exceeds available wallet balance (%s)', wallet_row.available;
  end if;

  if v_direction = 'credit' then
    new_available := wallet_row.available + _amount;
  else
    new_available := wallet_row.available - _amount;
  end if;

  update public.wallets set available = new_available where user_id = _user_id;

  insert into public.wallet_transactions (user_id, kind, amount, description, order_id)
  values (
    _user_id,
    case when v_direction = 'credit' then 'admin_credit' else 'admin_debit' end,
    case when v_direction = 'credit' then _amount else -_amount end,
    left(
      format('Administrator %s: %s%s', v_direction, v_reason, case when v_ref <> '' then format(' (ref: %s)', v_ref) else '' end),
      300
    ),
    null
  );

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    uid, v_email,
    case when v_direction = 'credit' then 'wallet.credit' else 'wallet.debit' end,
    'wallet', _user_id::text,
    format('Administrator %s of %s TZS for %s', v_direction, _amount, coalesce(nullif(target_email, ''), _user_id::text)),
    jsonb_build_object(
      'direction', v_direction,
      'amount', _amount,
      'reason', v_reason,
      'reference', v_ref,
      'old_available', wallet_row.available,
      'new_available', new_available,
      'adjustment_id', adj_id,
      'idempotency_key', v_key
    )
  );

  return jsonb_build_object(
    'ok', true, 'duplicate', false, 'adjustment_id', adj_id,
    'new_available', new_available
  );
end $$;

revoke all on function public.admin_adjust_wallet(uuid, text, numeric, text, text, text) from public, anon;
grant execute on function public.admin_adjust_wallet(uuid, text, numeric, text, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 6. Manual order refunds (atomic, partial allowed, no over-refund)
-- ---------------------------------------------------------------------
create table if not exists public.order_refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  admin_id uuid references auth.users(id) on delete set null,
  amount numeric not null check (amount > 0),
  reason text not null,
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists order_refunds_order_idx on public.order_refunds (order_id, created_at desc);

alter table public.order_refunds enable row level security;
revoke all on table public.order_refunds from public, anon, authenticated;
grant all on table public.order_refunds to service_role;
grant select on table public.order_refunds to authenticated;

drop policy if exists "admins read order refunds" on public.order_refunds;
create policy "admins read order refunds" on public.order_refunds
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

create or replace function public.admin_refund_order(
  _order_id uuid,
  _amount numeric,
  _reason text,
  _idempotency_key text default null
) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
  v_reason text := left(trim(coalesce(_reason, '')), 300);
  v_key text := coalesce(nullif(trim(_idempotency_key), ''), gen_random_uuid()::text);
  ord public.orders;
  existing public.order_refunds;
  wallet_row public.wallets;
  refund_id uuid;
  already_refunded numeric := 0;
  remaining numeric := 0;
  total_refunded numeric := 0;
  new_status text;
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  if _amount is null or _amount <> round(_amount) or _amount < 1 or _amount > 1000000000 then
    raise exception 'Enter a whole refund amount greater than 0';
  end if;
  if length(v_reason) < 3 then
    raise exception 'Enter a refund reason (at least 3 characters)';
  end if;

  select * into existing from public.order_refunds where idempotency_key = v_key;
  if found then
    if existing.order_id <> _order_id or existing.amount <> _amount then
      raise exception 'This idempotency key was already used for a different refund';
    end if;
    return jsonb_build_object('ok', true, 'duplicate', true, 'refund_id', existing.id);
  end if;

  select * into ord from public.orders where id = _order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if ord.status in ('rejected', 'cancelled', 'refunded') then
    raise exception 'This order is closed and its amount was already refunded or locked';
  end if;

  select coalesce(sum(amount), 0) into already_refunded
    from public.order_refunds where order_id = _order_id;
  remaining := ord.amount - already_refunded;
  if remaining <= 0 then
    raise exception 'This order has already been fully refunded';
  end if;
  if _amount > remaining then
    raise exception 'Refund exceeds the remaining refundable amount of %s TZS', remaining;
  end if;

  insert into public.order_refunds (
    order_id, user_id, admin_id, amount, reason, idempotency_key
  ) values (
    _order_id, ord.user_id, uid, _amount, v_reason, v_key
  ) on conflict (idempotency_key) do nothing returning id into refund_id;
  if refund_id is null then
    select * into existing from public.order_refunds where idempotency_key = v_key;
    if not found then
      raise exception 'Unable to record the refund. Please try again.';
    end if;
    if existing.order_id <> _order_id or existing.amount <> _amount then
      raise exception 'This idempotency key was already used for a different refund';
    end if;
    return jsonb_build_object('ok', true, 'duplicate', true, 'refund_id', existing.id);
  end if;

  select * into wallet_row from public.wallets where user_id = ord.user_id for update;
  if not found then
    raise exception 'Customer wallet not found';
  end if;

  update public.wallets
    set available = available + _amount,
        total_spent = greatest(0, coalesce(total_spent, 0) - _amount)
    where user_id = ord.user_id;

  insert into public.wallet_transactions (user_id, kind, amount, description, order_id)
  values (
    ord.user_id,
    'refund',
    _amount,
    left(format('Refund for order #%s: %s', ord.order_no, v_reason), 300),
    _order_id
  );

  total_refunded := already_refunded + _amount;
  new_status := ord.status;
  if total_refunded >= ord.amount then
    new_status := 'refunded';
    update public.orders
      set status = 'refunded',
          updated_at = now(),
          history = coalesce(history, '[]'::jsonb) || jsonb_build_array(
            jsonb_build_object(
              'status', 'refunded',
              'at', now(),
              'label', format('Manual full refund: %s TZS', _amount)
            )
          )
      where id = _order_id;
  else
    update public.orders
      set updated_at = now(),
          history = coalesce(history, '[]'::jsonb) || jsonb_build_array(
            jsonb_build_object(
              'status', ord.status,
              'at', now(),
              'label', format('Manual partial refund: %s TZS', _amount)
            )
          )
      where id = _order_id;
  end if;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    uid, v_email, 'order.refund', 'order', _order_id::text,
    format('Refunded %s TZS on order #%s', _amount, ord.order_no),
    jsonb_build_object(
      'order_no', ord.order_no,
      'refund_id', refund_id,
      'amount', _amount,
      'total_refunded', total_refunded,
      'order_amount', ord.amount,
      'reason', v_reason,
      'new_status', new_status,
      'idempotency_key', v_key
    )
  );

  return jsonb_build_object(
    'ok', true, 'duplicate', false, 'refund_id', refund_id,
    'total_refunded', total_refunded, 'remaining', ord.amount - total_refunded,
    'new_status', new_status
  );
end $$;

revoke all on function public.admin_refund_order(uuid, numeric, text, text) from public, anon;
grant execute on function public.admin_refund_order(uuid, numeric, text, text) to authenticated;

-- Re-declare automatic order-status refunds so a partial manual refund is
-- deducted from the automatic refund. This keeps reject/cancel automatic
-- refunds working while preventing a second full refund on the same order.
create or replace function public.admin_set_order_status(_order_id uuid, _status text, _reply text default null)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  o public.orders;
  prev_status text;
  dur int;
  already_refunded numeric := 0;
  auto_refund numeric := 0;
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Forbidden'; end if;
  if coalesce(_status, '') not in ('pending', 'processing', 'success', 'rejected', 'cancelled') then
    raise exception 'Invalid order status';
  end if;
  select * into o from public.orders where id = _order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if o.status in ('rejected', 'refunded', 'cancelled') then raise exception 'Order already closed'; end if;
  prev_status := o.status;
  select duration_hours into dur from public.services where id = o.service_id;
  if _status in ('rejected', 'cancelled') then
    select coalesce(sum(amount), 0) into already_refunded
      from public.order_refunds where order_id = o.id;
    auto_refund := greatest(0, o.amount - already_refunded);
    if auto_refund > 0 then
      update public.wallets
        set available = available + auto_refund,
            total_spent = greatest(0, coalesce(total_spent, 0) - auto_refund)
        where user_id = o.user_id;
      insert into public.wallet_transactions(user_id, kind, amount, description, order_id)
        values (o.user_id, 'refund', auto_refund, 'Order refund', o.id);
    end if;
  end if;
  update public.orders
    set status = _status,
        admin_reply = coalesce(_reply, admin_reply),
        updated_at = now(),
        expires_at = case when _status = 'success' and o.category = 'rental' and dur is not null
          then now() + make_interval(hours => dur) else expires_at end,
        history = coalesce(history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('status', _status, 'at', now(), 'label', coalesce(nullif(_reply, ''), initcap(_status))))
    where id = _order_id;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    auth.uid(), v_email, 'order.status', 'order', o.id::text,
    format('Order #%s (%s) changed from %s to %s', o.order_no, left(o.service_name, 60), prev_status, _status),
    jsonb_build_object(
      'order_no', o.order_no, 'old_status', prev_status, 'new_status', _status,
      'refunded', (_status in ('rejected', 'cancelled') and auto_refund > 0),
      'refund_amount', auto_refund, 'already_refunded', already_refunded, 'amount', o.amount
    )
  );
end $$;

revoke all on function public.admin_set_order_status(uuid, text, text) from public, anon;
grant execute on function public.admin_set_order_status(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 7. Service artwork, archiving and safe deletion
-- ---------------------------------------------------------------------
create or replace function public.admin_save_service_v2(
  _id uuid,
  _slug text,
  _name text,
  _category text,
  _brand text,
  _description text,
  _duration_hours integer,
  _delivery_time text,
  _price numeric,
  _available boolean,
  _requires_imei boolean,
  _is_new boolean,
  _is_pick text,
  _rank integer,
  _artwork_url text default '',
  _brand_logo_url text default ''
) returns public.services
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
  v_art text := left(trim(coalesce(_artwork_url, '')), 1000);
  v_logo text := left(trim(coalesce(_brand_logo_url, '')), 1000);
  saved public.services;
  prev public.services;
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  if v_art <> '' and v_art !~* '^(https?://[^/[:space:]\\]|/[^/[:space:]\\])' then
    raise exception 'Artwork URL must be an https URL or a site path';
  end if;
  if v_logo <> '' and v_logo !~* '^(https?://[^/[:space:]\\]|/[^/[:space:]\\])' then
    raise exception 'Brand logo URL must be an https URL or a site path';
  end if;

  saved := public.admin_save_service(
    _id, _slug, _name, _category, _brand, _description, _duration_hours,
    _delivery_time, _price, _available, _requires_imei, _is_new, _is_pick, _rank
  );
  select * into prev from public.services where id = saved.id;

  update public.services
    set artwork_url = v_art,
        brand_logo_url = v_logo
    where id = saved.id
    returning * into saved;

  if prev.artwork_url is distinct from saved.artwork_url
     or prev.brand_logo_url is distinct from saved.brand_logo_url then
    insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
    values (
      uid, v_email, 'service.artwork', 'service', saved.id::text,
      format('Updated artwork for %s', saved.name),
      jsonb_build_object(
        'old_artwork_url', prev.artwork_url,
        'new_artwork_url', saved.artwork_url,
        'old_brand_logo_url', prev.brand_logo_url,
        'new_brand_logo_url', saved.brand_logo_url
      )
    );
  end if;

  return saved;
end $$;

revoke all on function public.admin_save_service_v2(
  uuid, text, text, text, text, text, integer, text, numeric, boolean, boolean, boolean, text, integer, text, text
) from public, anon;
grant execute on function public.admin_save_service_v2(
  uuid, text, text, text, text, text, integer, text, numeric, boolean, boolean, boolean, text, integer, text, text
) to authenticated;

create or replace function public.admin_archive_service(_service_id uuid, _archive boolean default true)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
  prev public.services;
  saved public.services;
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  select * into prev from public.services where id = _service_id for update;
  if not found then
    raise exception 'Service not found';
  end if;
  if coalesce(_archive, true) then
    update public.services
      set archived_at = coalesce(archived_at, now()), available = false
      where id = _service_id returning * into saved;
  else
    update public.services
      set archived_at = null
      where id = _service_id returning * into saved;
  end if;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    uid, v_email,
    case when coalesce(_archive, true) then 'service.archive' else 'service.restore' end,
    'service', _service_id::text,
    format('%s service %s', case when coalesce(_archive, true) then 'Archived' else 'Restored' end, saved.name),
    jsonb_build_object('slug', saved.slug, 'old_available', prev.available, 'new_available', saved.available)
  );
  return jsonb_build_object('ok', true, 'archived', saved.archived_at is not null);
end $$;

revoke all on function public.admin_archive_service(uuid, boolean) from public, anon;
grant execute on function public.admin_archive_service(uuid, boolean) to authenticated;

create or replace function public.admin_delete_service(_service_id uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
  prev public.services;
  order_count bigint := 0;
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  select * into prev from public.services where id = _service_id for update;
  if not found then
    raise exception 'Service not found';
  end if;
  select count(*) into order_count from public.orders where service_id = _service_id;
  if order_count > 0 then
    raise exception 'This service has % order(s) in history. Archive it instead of deleting.', order_count;
  end if;

  delete from public.services where id = _service_id;
  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    uid, v_email, 'service.delete', 'service', _service_id::text,
    format('Permanently deleted service %s', prev.name),
    jsonb_build_object('slug', prev.slug, 'category', prev.category, 'price', prev.price)
  );
  return jsonb_build_object('ok', true, 'deleted', true);
end $$;

revoke all on function public.admin_delete_service(uuid) from public, anon;
grant execute on function public.admin_delete_service(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 7b. Role management hardening: serialize role changes so two concurrent
--     revocations can never remove the final administrator.
-- ---------------------------------------------------------------------
create or replace function public.admin_set_role(
  _user_id uuid,
  _role public.app_role,
  _grant boolean
) returns void
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
  target_email text := '';
  admin_count int := 0;
  already boolean := false;
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  -- One role mutation at a time; released automatically at transaction end.
  perform pg_advisory_xact_lock(hashtext('public.admin_set_role')::bigint);
  if _user_id is null then
    raise exception 'Choose a user account';
  end if;
  if _user_id = uid then
    raise exception 'You cannot change your own administrator access';
  end if;
  if _role is null then
    raise exception 'Choose a role';
  end if;
  select coalesce(email, '') into target_email from auth.users where id = _user_id;
  if not found then
    raise exception 'User account not found';
  end if;

  select exists(
    select 1 from public.user_roles where user_id = _user_id and role = _role
  ) into already;

  if coalesce(_grant, false) then
    if already then
      return;
    end if;
    insert into public.user_roles (user_id, role) values (_user_id, _role)
    on conflict (user_id, role) do nothing;
  else
    if not already then
      return;
    end if;
    if _role = 'admin' then
      select count(*) into admin_count from public.user_roles where role = 'admin';
      if admin_count <= 1 then
        raise exception 'At least one administrator must remain';
      end if;
    end if;
    delete from public.user_roles where user_id = _user_id and role = _role;
  end if;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    uid,
    v_email,
    case when coalesce(_grant, false) then 'admin.role.grant' else 'admin.role.revoke' end,
    'user_role',
    _user_id::text,
    format(
      '%s %s access %s %s',
      case when coalesce(_grant, false) then 'Granted' else 'Revoked' end,
      _role,
      case when coalesce(_grant, false) then 'for' else 'from' end,
      coalesce(nullif(target_email, ''), _user_id::text)
    ),
    jsonb_build_object('user_id', _user_id, 'email', target_email, 'role', _role, 'granted', coalesce(_grant, false))
  );
end $$;

revoke all on function public.admin_set_role(uuid, public.app_role, boolean) from public, anon;
grant execute on function public.admin_set_role(uuid, public.app_role, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- 8. Branding update + capability probe
-- ---------------------------------------------------------------------
create or replace function public.admin_update_branding(
  _logo_url text,
  _compact_logo_url text,
  _favicon_url text,
  _admin_logo_url text,
  _auth_artwork_url text
) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
  v_logo text := left(trim(coalesce(_logo_url, '')), 1000);
  v_compact text := left(trim(coalesce(_compact_logo_url, '')), 1000);
  v_favicon text := left(trim(coalesce(_favicon_url, '')), 1000);
  v_admin text := left(trim(coalesce(_admin_logo_url, '')), 1000);
  v_auth text := left(trim(coalesce(_auth_artwork_url, '')), 1000);
  prev public.site_branding;
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  if (v_logo <> '' and v_logo !~* '^(https?://[^/[:space:]\\]|/[^/[:space:]\\])')
     or (v_compact <> '' and v_compact !~* '^(https?://[^/[:space:]\\]|/[^/[:space:]\\])')
     or (v_favicon <> '' and v_favicon !~* '^(https?://[^/[:space:]\\]|/[^/[:space:]\\])')
     or (v_admin <> '' and v_admin !~* '^(https?://[^/[:space:]\\]|/[^/[:space:]\\])')
     or (v_auth <> '' and v_auth !~* '^(https?://[^/[:space:]\\]|/[^/[:space:]\\])') then
    raise exception 'Asset URLs must be https URLs or site paths';
  end if;

  select * into prev from public.site_branding where id = 1 for update;

  insert into public.site_branding (
    id, logo_url, compact_logo_url, favicon_url, admin_logo_url, auth_artwork_url, updated_at, updated_by
  ) values (1, v_logo, v_compact, v_favicon, v_admin, v_auth, now(), uid)
  on conflict (id) do update set
    logo_url = excluded.logo_url,
    compact_logo_url = excluded.compact_logo_url,
    favicon_url = excluded.favicon_url,
    admin_logo_url = excluded.admin_logo_url,
    auth_artwork_url = excluded.auth_artwork_url,
    updated_at = now(),
    updated_by = excluded.updated_by;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    uid, v_email, 'branding.update', 'site_branding', '1',
    'Updated website branding and assets',
    jsonb_build_object(
      'old_logo_url', coalesce(prev.logo_url, ''),
      'new_logo_url', v_logo,
      'old_compact_logo_url', coalesce(prev.compact_logo_url, ''),
      'new_compact_logo_url', v_compact,
      'old_favicon_url', coalesce(prev.favicon_url, ''),
      'new_favicon_url', v_favicon,
      'old_admin_logo_url', coalesce(prev.admin_logo_url, ''),
      'new_admin_logo_url', v_admin,
      'old_auth_artwork_url', coalesce(prev.auth_artwork_url, ''),
      'new_auth_artwork_url', v_auth
    )
  );

  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.admin_update_branding(text, text, text, text, text) from public, anon;
grant execute on function public.admin_update_branding(text, text, text, text, text) to authenticated;

create or replace function public.admin_get_capabilities()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then
    raise exception 'Administrator access required';
  end if;
  return jsonb_build_object(
    'upgrade', true,
    'assets_bucket', exists(select 1 from storage.buckets where id = 'site-assets'),
    'suspension', true,
    'profile_editing', true,
    'wallet_adjustments', true,
    'manual_refunds', true,
    'branding', true,
    'service_archive', true,
    'service_artwork', true
  );
end $$;

revoke all on function public.admin_get_capabilities() from public, anon;
grant execute on function public.admin_get_capabilities() to authenticated;

-- Reload PostgREST schema cache so the new columns and RPCs are visible.
notify pgrst, 'reload schema';
