-- Run this once in Supabase Dashboard -> SQL Editor for project kzifkvyyicinmmwswgvu.
-- Credits a Fimi Pay deposit exactly once. Callable only by the server (service_role).
create or replace function public.confirm_fimipay_deposit(_order_id uuid, _amount numeric)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  d public.deposit_requests;
begin
  select * into d from public.deposit_requests where id = _order_id for update;
  if not found then
    return false;
  end if;
  if d.status = 'approved' then
    return true;
  end if;
  if d.amount <> _amount then
    raise exception 'Deposit amount mismatch';
  end if;
  update public.deposit_requests
    set status = 'approved', reviewed_at = now()
    where id = _order_id;
  update public.wallets
    set available = available + d.amount,
        total_deposits = total_deposits + d.amount
    where user_id = d.user_id;
  insert into public.wallet_transactions(user_id, kind, amount, description)
    values (d.user_id, 'deposit', d.amount, 'Deposit via Fimi Pay (' || d.method || ')');
  return true;
end $$;

revoke all on function public.confirm_fimipay_deposit(uuid, numeric) from public, anon, authenticated;
grant execute on function public.confirm_fimipay_deposit(uuid, numeric) to service_role;
