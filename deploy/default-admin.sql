-- =====================================================================
-- TECHFIXUNLOCKER HUB - Default administrator account.
--
-- Project: kzifkvyyicinmmwswgvu
-- Run in Supabase Dashboard -> SQL Editor. Safe to run again.
--
-- What it does:
--   * Removes the administrator role from every other account.
--   * Makes vcffileonly@gmail.com the only administrator.
--   * Creates the account when it is missing and sets the password to 12345678.
--   * Confirms the email so the administrator console login works right away.
--
-- Change the password after the first sign-in (Administration -> Change password).
-- =====================================================================

do $$
declare
  v_email text := 'vcffileonly@gmail.com';
  v_password text := '12345678';
  v_uid uuid;
  v_created boolean := false;
begin
  -- Make pgcrypto (crypt / gen_salt) reachable on every Supabase project layout.
  perform set_config('search_path', 'public, extensions', true);

  -- 1. Find the account, or create it when it does not exist yet.
  select id into v_uid from auth.users where lower(email) = lower(v_email) limit 1;

  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_uid,
      'authenticated',
      'authenticated',
      v_email,
      crypt(v_password, gen_salt('bf')),
      now(),
      jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
      jsonb_build_object('display_name', 'TECHFIX Administrator', 'username', 'admin'),
      now(),
      now()
    );
    v_created := true;
  else
    -- Reset the existing account to the default password and confirm its email.
    update auth.users
      set encrypted_password = crypt(v_password, gen_salt('bf')),
          email_confirmed_at = coalesce(email_confirmed_at, now()),
          updated_at = now()
      where id = v_uid;
  end if;

  -- 2. Make sure the email login method exists for this account.
  if not exists (
    select 1 from auth.identities where user_id = v_uid and provider = 'email'
  ) then
    begin
      insert into auth.identities (
        provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
      ) values (
        v_uid::text,
        v_uid,
        jsonb_build_object(
          'sub', v_uid::text,
          'email', v_email,
          'email_verified', true,
          'phone_verified', false
        ),
        'email',
        now(),
        now(),
        now()
      );
    exception
      when undefined_column then
        -- Older GoTrue schema stores the subject in identities.id (text).
        insert into auth.identities (
          id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
        ) values (
          v_uid::text,
          v_uid,
          jsonb_build_object(
            'sub', v_uid::text,
            'email', v_email,
            'email_verified', true,
            'phone_verified', false
          ),
          'email',
          now(),
          now(),
          now()
        );
    end;
  end if;

  -- 3. Remove every other administrator, then make this account the only admin.
  delete from public.user_roles where role = 'admin' and user_id <> v_uid;
  insert into public.user_roles (user_id, role)
    values (v_uid, 'admin')
    on conflict (user_id, role) do nothing;

  -- 4. Make sure the profile and wallet exist (the signup trigger normally creates them).
  insert into public.profiles (id, display_name, username)
    values (v_uid, 'TECHFIX Administrator', 'admin')
    on conflict (id) do nothing;
  insert into public.wallets (user_id)
    values (v_uid)
    on conflict (user_id) do nothing;

  insert into public.admin_audit_log (
    actor_id, actor_email, action, target_type, target_id, summary, details
  ) values (
    null,
    'system',
    'admin.role.bootstrap',
    'user_role',
    v_uid::text,
    case
      when v_created then
        'Created default administrator ' || v_email || ' and removed all other administrators'
      else
        'Set ' || v_email || ' as the default administrator and removed all other administrators'
    end,
    jsonb_build_object('email', v_email, 'created', v_created)
  );
end $$;
