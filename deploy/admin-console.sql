-- =====================================================================
-- TECHFIXUNLOCKER HUB - Administrator console, price management &
-- global maintenance mode.
--
-- Project: kzifkvyyicinmmwswgvu
-- Run in Supabase Dashboard -> SQL Editor. Idempotent: safe to run again.
--
-- Adds:
--   * public.site_settings        (singleton maintenance switch + message)
--   * public.admin_audit_log      (price, order, deposit, admin & maintenance audit)
--   * public.maintenance_active() / public.get_maintenance_status()
--   * public.admin_set_maintenance()
--   * public.admin_save_service() / public.admin_set_service_price()
--   * public.admin_update_ticket() (+ support_tickets.admin_reply / updated_at)
--   * audit logging added to admin_set_order_status / admin_review_deposit
--   * maintenance enforcement in place_order / claim_order and in the
--     customer insert/update RLS policies
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Site settings (singleton row id = 1)
-- ---------------------------------------------------------------------
create table if not exists public.site_settings (
  id smallint primary key default 1 check (id = 1),
  maintenance_enabled boolean not null default false,
  maintenance_message text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.site_settings enable row level security;
revoke all on table public.site_settings from public, anon, authenticated;
grant all on table public.site_settings to service_role;

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 2. Administrator audit log
-- ---------------------------------------------------------------------
create table if not exists public.admin_audit_log (
  id bigserial primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text not null default '',
  action text not null,
  target_type text not null default '',
  target_id text not null default '',
  summary text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);

alter table public.admin_audit_log enable row level security;
revoke all on table public.admin_audit_log from public, anon, authenticated;
grant select on table public.admin_audit_log to authenticated;
grant all on table public.admin_audit_log to service_role;
grant usage, select on sequence public.admin_audit_log_id_seq to service_role;

drop policy if exists "admins read audit log" on public.admin_audit_log;
create policy "admins read audit log" on public.admin_audit_log
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

-- ---------------------------------------------------------------------
-- 3. Maintenance status helpers (public read, no secrets)
-- ---------------------------------------------------------------------
create or replace function public.maintenance_active()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select maintenance_enabled from public.site_settings where id = 1), false)
$$;

create or replace function public.get_maintenance_status()
returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'enabled', coalesce(s.maintenance_enabled, false),
    'message', coalesce(s.maintenance_message, ''),
    'updated_at', s.updated_at
  )
  from (select 1) as one
  left join public.site_settings s on s.id = 1
$$;

revoke all on function public.maintenance_active() from public;
grant execute on function public.maintenance_active() to anon, authenticated, service_role;
revoke all on function public.get_maintenance_status() from public;
grant execute on function public.get_maintenance_status() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- 4. Enable / disable global maintenance mode (administrators only)
-- ---------------------------------------------------------------------
create or replace function public.admin_set_maintenance(_enabled boolean, _message text default '')
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  prev public.site_settings;
  msg text := left(trim(coalesce(_message, '')), 500);
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;

  select * into prev from public.site_settings where id = 1 for update;

  insert into public.site_settings (id, maintenance_enabled, maintenance_message, updated_at, updated_by)
  values (1, coalesce(_enabled, false), msg, now(), uid)
  on conflict (id) do update
    set maintenance_enabled = excluded.maintenance_enabled,
        maintenance_message = excluded.maintenance_message,
        updated_at = now(),
        updated_by = excluded.updated_by;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    uid,
    v_email,
    case when coalesce(_enabled, false) then 'maintenance.enable' else 'maintenance.disable' end,
    'site_settings',
    '1',
    case when coalesce(_enabled, false)
      then 'Enabled system maintenance mode'
      else 'Disabled system maintenance mode'
    end,
    jsonb_build_object(
      'previous', coalesce(prev.maintenance_enabled, false),
      'enabled', coalesce(_enabled, false),
      'message', msg
    )
  );

  return public.get_maintenance_status();
end $$;

revoke all on function public.admin_set_maintenance(boolean, text) from public, anon;
grant execute on function public.admin_set_maintenance(boolean, text) to authenticated;

-- ---------------------------------------------------------------------
-- 5. Service management (Tool Rental + Activation + all services)
-- ---------------------------------------------------------------------
create or replace function public.admin_set_service_price(
  _service_id uuid,
  _price numeric,
  _available boolean default null
) returns public.services
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  prev public.services;
  saved public.services;
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  if _price is null or _price <> round(_price) or _price < 1 or _price > 1000000000 then
    raise exception 'Enter a valid price greater than 0';
  end if;

  select * into prev from public.services where id = _service_id for update;
  if not found then
    raise exception 'Service not found';
  end if;

  update public.services
    set price = _price,
        available = coalesce(_available, prev.available)
    where id = _service_id
    returning * into saved;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    uid,
    v_email,
    case when prev.available is distinct from saved.available and prev.price = saved.price
      then 'service.availability' else 'service.price' end,
    'service',
    saved.id::text,
    case when prev.price is distinct from saved.price
      then format('Changed %s price from %s TZS to %s TZS', saved.name, prev.price, saved.price)
      else format('%s %s', case when saved.available then 'Enabled' else 'Disabled' end, saved.name)
    end,
    jsonb_build_object(
      'slug', saved.slug,
      'category', saved.category,
      'old_price', prev.price,
      'new_price', saved.price,
      'old_available', prev.available,
      'new_available', saved.available
    )
  );

  return saved;
end $$;

revoke all on function public.admin_set_service_price(uuid, numeric, boolean) from public, anon;
grant execute on function public.admin_set_service_price(uuid, numeric, boolean) to authenticated;

create or replace function public.admin_save_service(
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
  _rank integer
) returns public.services
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  prev public.services;
  saved public.services;
  v_slug text := lower(trim(coalesce(_slug, '')));
  v_name text := trim(coalesce(_name, ''));
  v_brand text := trim(coalesce(_brand, ''));
  v_delivery text := trim(coalesce(_delivery_time, ''));
  v_pick text := nullif(trim(coalesce(_is_pick, '')), '');
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  if length(v_name) < 2 or length(v_name) > 160 then
    raise exception 'Enter a service name between 2 and 160 characters';
  end if;
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_slug) > 80 then
    raise exception 'Enter a valid slug using lowercase letters, numbers and hyphens';
  end if;
  if coalesce(_category, '') not in ('imei', 'licenses', 'rental', 'files') then
    raise exception 'Choose a valid service category';
  end if;
  if length(v_brand) < 1 or length(v_brand) > 60 then
    raise exception 'Enter a brand or tool name';
  end if;
  if v_delivery = '' or length(v_delivery) > 40 then
    raise exception 'Enter a delivery time';
  end if;
  if _price is null or _price <> round(_price) or _price < 1 or _price > 1000000000 then
    raise exception 'Enter a valid price greater than 0';
  end if;
  if _category = 'rental' and _duration_hours is null then
    raise exception 'Rental services need a duration in hours';
  end if;
  if _duration_hours is not null and (_duration_hours < 1 or _duration_hours > 10000) then
    raise exception 'Duration must be between 1 and 10,000 hours';
  end if;
  if v_pick is not null and v_pick not in ('unlocktool', 'chimera', 'rental') then
    raise exception 'Choose a valid featured group';
  end if;
  if _rank is not null and (_rank < 1 or _rank > 9999) then
    raise exception 'Rank must be between 1 and 9,999';
  end if;

  if _id is null then
    begin
      insert into public.services (
        slug, name, category, brand, description, duration_hours, delivery_time,
        price, available, requires_imei, is_new, is_pick, rank
      ) values (
        v_slug, v_name, _category, v_brand, left(coalesce(_description, ''), 2000),
        _duration_hours, v_delivery, _price, coalesce(_available, true),
        coalesce(_requires_imei, false), coalesce(_is_new, false), v_pick, _rank
      ) returning * into saved;
    exception when unique_violation then
      raise exception 'A service with the slug "%" already exists', v_slug;
    end;

    insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
    values (
      uid, v_email, 'service.create', 'service', saved.id::text,
      format('Added service %s (%s TZS)', saved.name, saved.price),
      jsonb_build_object('slug', saved.slug, 'category', saved.category, 'price', saved.price, 'available', saved.available)
    );
    return saved;
  end if;

  select * into prev from public.services where id = _id for update;
  if not found then
    raise exception 'Service not found';
  end if;

  begin
    update public.services set
      slug = v_slug,
      name = v_name,
      category = _category,
      brand = v_brand,
      description = left(coalesce(_description, ''), 2000),
      duration_hours = _duration_hours,
      delivery_time = v_delivery,
      price = _price,
      available = coalesce(_available, prev.available),
      requires_imei = coalesce(_requires_imei, prev.requires_imei),
      is_new = coalesce(_is_new, prev.is_new),
      is_pick = v_pick,
      rank = _rank
    where id = _id
    returning * into saved;
  exception when unique_violation then
    raise exception 'A service with the slug "%" already exists', v_slug;
  end;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    uid,
    v_email,
    case
      when prev.price is distinct from saved.price then 'service.price'
      when prev.available is distinct from saved.available then 'service.availability'
      else 'service.update'
    end,
    'service',
    saved.id::text,
    case
      when prev.price is distinct from saved.price and prev.name = saved.name
        then format('Changed %s price from %s TZS to %s TZS', saved.name, prev.price, saved.price)
      when prev.price is distinct from saved.price
        then format('Updated %s and changed price from %s TZS to %s TZS', saved.name, prev.price, saved.price)
      when prev.available is distinct from saved.available
        then format('%s %s', case when saved.available then 'Enabled' else 'Disabled' end, saved.name)
      else format('Updated service %s', saved.name)
    end,
    jsonb_build_object(
      'slug', saved.slug,
      'old_price', prev.price,
      'new_price', saved.price,
      'old_available', prev.available,
      'new_available', saved.available,
      'old_name', prev.name,
      'new_name', saved.name,
      'old_category', prev.category,
      'new_category', saved.category
    )
  );
  return saved;
end $$;

revoke all on function public.admin_save_service(
  uuid, text, text, text, text, text, integer, text, numeric, boolean, boolean, boolean, text, integer
) from public, anon;
grant execute on function public.admin_save_service(
  uuid, text, text, text, text, text, integer, text, numeric, boolean, boolean, boolean, text, integer
) to authenticated;

-- ---------------------------------------------------------------------
-- 6. Support tickets: administrator reply + status
-- ---------------------------------------------------------------------
alter table public.support_tickets add column if not exists admin_reply text not null default '';
alter table public.support_tickets add column if not exists updated_at timestamptz not null default now();

create or replace function public.admin_update_ticket(
  _id uuid,
  _status text,
  _reply text default null
) returns public.support_tickets
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  prev public.support_tickets;
  saved public.support_tickets;
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;
  if coalesce(_status, '') not in ('open', 'in_progress', 'resolved') then
    raise exception 'Choose a valid ticket status';
  end if;
  if _reply is not null and length(_reply) > 3000 then
    raise exception 'Reply must be 3,000 characters or fewer';
  end if;

  select * into prev from public.support_tickets where id = _id for update;
  if not found then
    raise exception 'Ticket not found';
  end if;

  update public.support_tickets
    set status = _status,
        admin_reply = coalesce(_reply, prev.admin_reply),
        updated_at = now()
    where id = _id
    returning * into saved;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    uid, v_email, 'ticket.update', 'support_ticket', saved.id::text,
    format('Support ticket "%s" marked %s', left(saved.subject, 80), replace(saved.status, '_', ' ')),
    jsonb_build_object('old_status', prev.status, 'new_status', saved.status, 'replied', (saved.admin_reply is distinct from prev.admin_reply))
  );
  return saved;
end $$;

revoke all on function public.admin_update_ticket(uuid, text, text) from public, anon;
grant execute on function public.admin_update_ticket(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 7. Orders & deposits: keep existing behaviour, add audit entries
-- ---------------------------------------------------------------------
create or replace function public.admin_set_order_status(_order_id uuid, _status text, _reply text default null)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  o public.orders;
  prev_status text;
  dur int;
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
    update public.wallets set available = available + o.amount, total_spent = total_spent - o.amount where user_id = o.user_id;
    insert into public.wallet_transactions(user_id, kind, amount, description, order_id)
      values (o.user_id, 'refund', o.amount, 'Order refund', o.id);
  end if;
  update public.orders
    set status = _status,
        admin_reply = coalesce(_reply, admin_reply),
        updated_at = now(),
        expires_at = case when _status = 'success' and o.category = 'rental' and dur is not null
          then now() + make_interval(hours => dur) else expires_at end,
        history = history || jsonb_build_array(jsonb_build_object('status', _status, 'at', now(), 'label', coalesce(nullif(_reply, ''), initcap(_status))))
    where id = _order_id;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    auth.uid(), v_email, 'order.status', 'order', o.id::text,
    format('Order #%s (%s) changed from %s to %s', o.order_no, left(o.service_name, 60), prev_status, _status),
    jsonb_build_object('order_no', o.order_no, 'old_status', prev_status, 'new_status', _status, 'refunded', (_status in ('rejected', 'cancelled')), 'amount', o.amount)
  );
end $$;

revoke all on function public.admin_set_order_status(uuid, text, text) from public, anon;
grant execute on function public.admin_set_order_status(uuid, text, text) to authenticated;

create or replace function public.admin_review_deposit(_id uuid, _approve boolean)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  d public.deposit_requests;
  v_email text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', '');
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Forbidden'; end if;
  select * into d from public.deposit_requests where id = _id and status = 'pending' for update;
  if not found then raise exception 'Deposit already reviewed'; end if;
  update public.deposit_requests
    set status = case when _approve then 'approved' else 'rejected' end, reviewed_at = now()
    where id = _id;
  if _approve then
    update public.wallets set available = available + d.amount, total_deposits = total_deposits + d.amount where user_id = d.user_id;
    insert into public.wallet_transactions(user_id, kind, amount, description)
      values (d.user_id, 'deposit', d.amount, 'Deposit via ' || d.method);
  end if;

  insert into public.admin_audit_log (actor_id, actor_email, action, target_type, target_id, summary, details)
  values (
    auth.uid(), v_email,
    case when _approve then 'deposit.approve' else 'deposit.reject' end,
    'deposit', d.id::text,
    format('%s deposit of %s TZS via %s', case when _approve then 'Approved' else 'Rejected' end, d.amount, d.method),
    jsonb_build_object('amount', d.amount, 'method', d.method, 'reference', d.reference, 'user_id', d.user_id)
  );
end $$;

revoke all on function public.admin_review_deposit(uuid, boolean) from public, anon;
grant execute on function public.admin_review_deposit(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- 8. Customer operations: blocked while maintenance mode is active
-- ---------------------------------------------------------------------
create or replace function public.place_order(_service_id uuid, _imei text default null, _note text default null)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare s public.services; o uuid; uid uuid := auth.uid(); bal numeric;
begin
  if uid is null then raise exception 'Sign in required'; end if;
  if public.maintenance_active() then
    raise exception 'Our system is temporarily undergoing maintenance. Please try again in a few minutes.';
  end if;
  select * into s from public.services where id = _service_id and available;
  if not found then raise exception 'Service unavailable'; end if;
  if s.requires_imei and (coalesce(length(trim(_imei)), 0) < 8 or length(_imei) > 40) then
    raise exception 'Enter a valid IMEI or serial number';
  end if;
  select available into bal from public.wallets where user_id = uid for update;
  if bal < s.price then raise exception 'Insufficient balance'; end if;
  update public.wallets set available = available - s.price, total_spent = total_spent + s.price where user_id = uid;
  insert into public.orders(user_id, service_id, service_name, category, amount, status, imei, note, expires_at, history)
  values (uid, s.id, s.name, s.category, s.price, 'pending', nullif(trim(_imei), ''), left(_note, 500), null,
    jsonb_build_array(jsonb_build_object('status', 'pending', 'at', now(), 'label', 'Order placed')))
  returning id into o;
  insert into public.wallet_transactions(user_id, kind, amount, description, order_id)
    values (uid, 'payment', -s.price, 'Order payment', o);
  return o;
end $$;
revoke execute on function public.place_order(uuid, text, text) from public, anon;
grant execute on function public.place_order(uuid, text, text) to authenticated;

create or replace function public.claim_order(_order_id uuid, _reason text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if public.maintenance_active() then
    raise exception 'Our system is temporarily undergoing maintenance. Please try again in a few minutes.';
  end if;
  update public.orders
    set status = 'claim', note = left(_reason, 500), updated_at = now(),
        history = history || jsonb_build_array(jsonb_build_object('status', 'claim', 'at', now(), 'label', 'Claim opened'))
    where id = _order_id and user_id = auth.uid() and status in ('success', 'processing');
  if not found then raise exception 'This order cannot be claimed'; end if;
end $$;
revoke execute on function public.claim_order(uuid, text) from public, anon;
grant execute on function public.claim_order(uuid, text) to authenticated;

-- Customer writes blocked while maintenance is active (administrators keep access).
drop policy if exists "own deposits create" on public.deposit_requests;
create policy "own deposits create" on public.deposit_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and not public.maintenance_active());

drop policy if exists "own tickets create" on public.support_tickets;
create policy "own tickets create" on public.support_tickets for insert to authenticated
  with check (user_id = auth.uid() and status = 'open' and not public.maintenance_active());

drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update to authenticated
  using (id = auth.uid() and (not public.maintenance_active() or public.has_role(auth.uid(), 'admin')))
  with check (id = auth.uid());

-- ---------------------------------------------------------------------
-- 9b. Administrator role management (never allows self-escalation or
--     removing the last remaining administrator).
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
-- 9c. Directory of customer accounts for administrators (emails,
--     wallets and role flags). Callable only by verified admins.
-- ---------------------------------------------------------------------
create or replace function public.admin_list_users()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  result jsonb;
begin
  if uid is null or not public.has_role(uid, 'admin') then
    raise exception 'Administrator access required';
  end if;

  select coalesce(jsonb_agg(row_to_json(x) order by x.joined_at desc), '[]'::jsonb)
  into result
  from (
    select
      u.id as user_id,
      coalesce(u.email, '') as email,
      coalesce(p.display_name, '') as display_name,
      coalesce(p.username, '') as username,
      coalesce(p.phone, '') as phone,
      u.created_at as joined_at,
      u.last_sign_in_at as last_sign_in_at,
      (u.email_confirmed_at is not null) as email_confirmed,
      (u.banned_until is not null and u.banned_until > now()) as banned,
      exists(
        select 1 from public.user_roles r where r.user_id = u.id and r.role = 'admin'
      ) as is_admin,
      coalesce(w.available, 0) as wallet_available,
      coalesce(w.locked, 0) as wallet_locked,
      coalesce(w.total_deposits, 0) as total_deposits,
      coalesce(w.total_spent, 0) as total_spent,
      (select count(*) from public.orders o where o.user_id = u.id) as orders_count,
      (
        select coalesce(sum(o.amount), 0) from public.orders o
        where o.user_id = u.id and o.status not in ('rejected', 'cancelled', 'refunded')
      ) as orders_spent
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.wallets w on w.user_id = u.id
  ) x;

  return result;
end $$;

revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- ---------------------------------------------------------------------
-- 10. Helpful indexes (non-destructive)
-- ---------------------------------------------------------------------
create index if not exists orders_user_created_idx on public.orders (user_id, created_at desc);
create index if not exists deposit_requests_user_created_idx on public.deposit_requests (user_id, created_at desc);
create index if not exists support_tickets_user_created_idx on public.support_tickets (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- 10. Optional bootstrap (only needed when there is no administrator yet).
--     Uncomment and replace the email to promote an existing account.
-- ---------------------------------------------------------------------
-- insert into public.user_roles (user_id, role)
-- select id, 'admin' from auth.users where lower(email) = lower('you@example.com')
-- on conflict (user_id, role) do nothing;
