create type public.app_role as enum ('admin','user');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create table public.profiles (id uuid primary key references auth.users(id) on delete cascade, display_name text, username text, avatar_url text, phone text, language text not null default 'en', currency text not null default 'TZS', referral_code text unique not null default upper(substr(md5(random()::text),1,8)), referred_by uuid, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
grant select, update on public.profiles to authenticated; grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update (referral_code, referred_by, id) on public.profiles from authenticated;

create table public.wallets (user_id uuid primary key, available numeric(14,0) not null default 0, locked numeric(14,0) not null default 0, total_deposits numeric(14,0) not null default 0, total_spent numeric(14,0) not null default 0);
grant select on public.wallets to authenticated; grant all on public.wallets to service_role;
alter table public.wallets enable row level security;
create policy "own wallet" on public.wallets for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));

create table public.services (id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, category text not null check (category in ('imei','licenses','rental','files')), brand text not null, description text not null default '', duration_hours int, delivery_time text not null, price numeric(14,0) not null, available boolean not null default true, requires_imei boolean not null default false, rank int, is_new boolean not null default false, is_pick text, created_at timestamptz not null default now());
grant select on public.services to anon, authenticated; grant insert, update, delete on public.services to authenticated; grant all on public.services to service_role;
alter table public.services enable row level security;
create policy "public catalogue" on public.services for select to anon, authenticated using (true);
create policy "admin manage services" on public.services for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.orders (id uuid primary key default gen_random_uuid(), order_no bigserial unique, user_id uuid not null, service_id uuid not null references public.services(id), service_name text not null, category text not null, amount numeric(14,0) not null, status text not null default 'pending' check (status in ('pending','processing','success','rejected','cancelled','refunded','claim')), imei text, note text, admin_reply text, expires_at timestamptz, history jsonb not null default '[]'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
grant select on public.orders to authenticated; grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "own orders" on public.orders for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));

create table public.wallet_transactions (id uuid primary key default gen_random_uuid(), user_id uuid not null, kind text not null, amount numeric(14,0) not null, description text not null, order_id uuid, created_at timestamptz not null default now());
grant select on public.wallet_transactions to authenticated; grant all on public.wallet_transactions to service_role;
alter table public.wallet_transactions enable row level security;
create policy "own tx" on public.wallet_transactions for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));

create table public.deposit_requests (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid(), amount numeric(14,0) not null check (amount >= 1000 and amount <= 10000000), method text not null, reference text not null check (length(reference) between 4 and 80), status text not null default 'pending' check (status in ('pending','approved','rejected')), created_at timestamptz not null default now(), reviewed_at timestamptz);
grant select, insert on public.deposit_requests to authenticated; grant all on public.deposit_requests to service_role;
alter table public.deposit_requests enable row level security;
create policy "own deposits read" on public.deposit_requests for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "own deposits create" on public.deposit_requests for insert to authenticated with check (user_id = auth.uid() and status = 'pending');

create table public.support_tickets (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid(), subject text not null check (length(subject) between 3 and 150), message text not null check (length(message) between 5 and 3000), order_no bigint, status text not null default 'open', created_at timestamptz not null default now());
grant select, insert on public.support_tickets to authenticated; grant update on public.support_tickets to authenticated; grant all on public.support_tickets to service_role;
alter table public.support_tickets enable row level security;
create policy "own tickets read" on public.support_tickets for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "own tickets create" on public.support_tickets for insert to authenticated with check (user_id = auth.uid() and status='open');
create policy "admin tickets update" on public.support_tickets for update to authenticated using (public.has_role(auth.uid(),'admin'));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare ref uuid;
begin
  select id into ref from public.profiles where referral_code = upper(new.raw_user_meta_data->>'ref');
  insert into public.profiles(id, display_name, username, referred_by) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)), new.raw_user_meta_data->>'username', ref);
  insert into public.wallets(user_id) values (new.id);
  insert into public.user_roles(user_id, role) values (new.id, 'user');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.place_order(_service_id uuid, _imei text default null, _note text default null) returns uuid language plpgsql security definer set search_path = public as $$
declare s public.services; o uuid; uid uuid := auth.uid(); bal numeric;
begin
  if uid is null then raise exception 'Sign in required'; end if;
  select * into s from public.services where id=_service_id and available;
  if not found then raise exception 'Service unavailable'; end if;
  if s.requires_imei and (coalesce(length(trim(_imei)),0) < 8 or length(_imei) > 40) then raise exception 'Enter a valid IMEI or serial number'; end if;
  select available into bal from public.wallets where user_id=uid for update;
  if bal < s.price then raise exception 'Insufficient balance'; end if;
  update public.wallets set available=available-s.price, total_spent=total_spent+s.price where user_id=uid;
  insert into public.orders(user_id, service_id, service_name, category, amount, status, imei, note, expires_at, history)
  values (uid, s.id, s.name, s.category, s.price, 'pending', nullif(trim(_imei),''), left(_note,500), null,
    jsonb_build_array(jsonb_build_object('status','pending','at',now(),'label','Order placed')))
  returning id into o;
  insert into public.wallet_transactions(user_id, kind, amount, description, order_id) values (uid,'payment',-s.price,'Order payment', o);
  return o;
end $$;
revoke execute on function public.place_order(uuid,text,text) from public, anon; grant execute on function public.place_order(uuid,text,text) to authenticated;

create or replace function public.admin_set_order_status(_order_id uuid, _status text, _reply text default null) returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; dur int;
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'Forbidden'; end if;
  select * into o from public.orders where id=_order_id for update;
  if o.status in ('rejected','refunded','cancelled') then raise exception 'Order already closed'; end if;
  select duration_hours into dur from public.services where id=o.service_id;
  if _status in ('rejected','cancelled') then
    update public.wallets set available=available+o.amount, total_spent=total_spent-o.amount where user_id=o.user_id;
    insert into public.wallet_transactions(user_id,kind,amount,description,order_id) values (o.user_id,'refund',o.amount,'Order refund',o.id);
  end if;
  update public.orders set status=_status, admin_reply=coalesce(_reply,admin_reply), updated_at=now(),
    expires_at = case when _status='success' and o.category='rental' and dur is not null then now() + make_interval(hours=>dur) else expires_at end,
    history = history || jsonb_build_array(jsonb_build_object('status',_status,'at',now(),'label',coalesce(_reply,initcap(_status))))
  where id=_order_id;
end $$;
revoke execute on function public.admin_set_order_status(uuid,text,text) from public, anon; grant execute on function public.admin_set_order_status(uuid,text,text) to authenticated;

create or replace function public.claim_order(_order_id uuid, _reason text) returns void language plpgsql security definer set search_path = public as $$
begin
  update public.orders set status='claim', note=left(_reason,500), updated_at=now(), history = history || jsonb_build_array(jsonb_build_object('status','claim','at',now(),'label','Claim opened'))
  where id=_order_id and user_id=auth.uid() and status in ('success','processing');
  if not found then raise exception 'This order cannot be claimed'; end if;
end $$;
revoke execute on function public.claim_order(uuid,text) from public, anon; grant execute on function public.claim_order(uuid,text) to authenticated;

create or replace function public.admin_review_deposit(_id uuid, _approve boolean) returns void language plpgsql security definer set search_path = public as $$
declare d public.deposit_requests;
begin
  if not public.has_role(auth.uid(),'admin') then raise exception 'Forbidden'; end if;
  select * into d from public.deposit_requests where id=_id and status='pending' for update;
  if not found then raise exception 'Deposit already reviewed'; end if;
  update public.deposit_requests set status = case when _approve then 'approved' else 'rejected' end, reviewed_at=now() where id=_id;
  if _approve then
    update public.wallets set available=available+d.amount, total_deposits=total_deposits+d.amount where user_id=d.user_id;
    insert into public.wallet_transactions(user_id,kind,amount,description) values (d.user_id,'deposit',d.amount,'Deposit via '||d.method);
  end if;
end $$;
revoke execute on function public.admin_review_deposit(uuid,boolean) from public, anon; grant execute on function public.admin_review_deposit(uuid,boolean) to authenticated;

create or replace view public.referral_stats with (security_invoker = on) as select referred_by as user_id, count(*) as invited from public.profiles where referred_by is not null group by referred_by;

insert into public.services(slug,name,category,brand,description,duration_hours,delivery_time,price,rank,is_new,is_pick,requires_imei) values
('unlocktool-12m','UnlockTool 12 Months New License / Renewal','licenses','UnlockTool','Full-year activation for UnlockTool on your existing or new account.',null,'1-6 h',126484,null,false,'unlocktool',false),
('unlocktool-6m','UnlockTool 6 Months New License / Renewal','licenses','UnlockTool','Six-month UnlockTool activation.',null,'1-6 h',75217,null,false,'unlocktool',false),
('unlocktool-3m','UnlockTool 3 Months New License / Renewal','licenses','UnlockTool','Three-month UnlockTool activation.',null,'1-6 h',49502,null,false,'unlocktool',false),
('chimera-premium','Chimera Tool Premium (Username/Dongle) 1 Year','licenses','Chimera','Premium yearly license with all supported brands.',null,'1-10 min',556546,null,false,'chimera',false),
('chimera-pro','Chimera Tool Professional (Username/Dongle) 1 Year','licenses','Chimera','Professional yearly license.',null,'1-10 min',442145,null,false,'chimera',false),
('chimera-basic','Chimera Tool Basic 1 Year','licenses','Chimera','Basic yearly license.',null,'1-10 min',293732,null,false,'chimera',false),
('unlocktool-rent-6h','UnlockTool Rent [6 hours]','rental','UnlockTool','Remote UnlockTool account access for six hours.',6,'Instant',630,1,false,'rental',false),
('tsm-rent-3h','TSM Tool Rent [3 hours]','rental','TSM','Remote TSM Tool access for three hours.',3,'Instant',1576,2,false,'rental',false),
('dft-rent-48h','DFT Pro Tool Rent [48 hours]','rental','DFT Pro','Remote DFT Pro access for two days.',48,'Instant',3403,3,false,'rental',false),
('unlocktool-rent-24h','UnlockTool Rent [24 hours]','rental','UnlockTool','Remote UnlockTool access for a full day.',24,'Instant',2364,4,false,null,false),
('amt-rent-2h','AMT Android Multi Tool Rent [2 hours]','rental','AMT','Remote AMT access for two hours.',2,'Instant',630,5,false,null,false),
('phoenix-service','Phoenix Service Tool [Samsung + Nokia HMD + OPPO + Realme + OnePlus]','licenses','Phoenix','Activation for Phoenix Service Tool multi-brand pack.',null,'Minutes',2679,6,false,null,false),
('llm-credit','053LLM Tool Credit Refill (Existing User)','licenses','053LLM','Credit top-up for existing 053LLM users.',null,'Minutes',2360,7,false,null,false),
('mdmfix-rent-6h','MDM Fix Tool Rent [6 hours]','rental','MDM Fix','Remote MDM Fix Tool access for six hours.',6,'Instant',2836,8,false,null,false),
('cerberus-rent-12h','Cerberus Tool Pro Rent [12 hours]','rental','Cerberus','Remote Cerberus Pro access for twelve hours.',12,'Instant',2836,null,true,null,false),
('fenix-12m','Fenix Tool 12 Months Activation','licenses','Fenix','Instant yearly Fenix Tool activation.',null,'Minutes',130499,null,true,null,false),
('iapro-erase','IAPro Passcode Erase iPhone & iPad iOS 18-27.x License','imei','IAPro','License key for supported iPhone and iPad passcode erase by serial number.',null,'5-10 min',9060,null,true,null,true),
('iezpro-eraser','IEZPro Eraser A17 / 15 Pro to 17 Pro Max Lifetime','imei','IEZPro','Lifetime license registered to a device serial.',null,'Minutes',12133,null,true,null,true),
('otix-eraser','OTIX Eraser Pro iPhone & iPad Lifetime License','imei','OTIX','Lifetime license key registered to device serial.',null,'Minutes',26472,null,true,null,true),
('network-unlock','Network Unlock by IMEI (Supported Carriers)','imei','IMEI','Carrier network unlock for supported devices. Eligibility checked before processing.',null,'1-3 days',45000,null,false,null,true),
('frp-samsung','Samsung FRP Service (Owner Verified)','imei','Samsung','FRP service for owner-verified Samsung devices.',null,'1-24 h',18000,null,false,null,true),
('eft-rent-6h','EFT Pro Rent [6 hours]','rental','EFT Pro','Remote EFT Pro access for six hours.',6,'Instant',1922,null,true,null,false),
('firmware-samsung','Samsung Combination & Firmware Files','files','Samsung','Verified firmware and combination file download access.',null,'Instant',3500,null,false,null,false),
('firmware-xiaomi','Xiaomi Flash File Access','files','Xiaomi','Device-specific Xiaomi flash file delivery.',null,'Minutes',2500,null,false,null,false),
('files-tecno','Tecno / Infinix Software Files','files','Tecno','Software files for supported Tecno and Infinix models.',null,'Minutes',2800,null,true,null,false);