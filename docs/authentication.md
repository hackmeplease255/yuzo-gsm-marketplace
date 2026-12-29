# Authentication

## Customer auth

- Supabase Auth via `@supabase/supabase-js`. Browser client in
  `src/integrations/supabase/client.ts` (generated, uses preview storage broker).
- `SessionProvider` (`src/components/marketplace/login/session.tsx`) subscribes
  to `onAuthStateChange`, exposes `user`, `ready`, `recovery`, `signOut`.
- Auth flows live in `AuthForm` (`src/components/marketplace/login/auth-form.tsx`):
  login, register, forgot password, reset password, Google OAuth, MFA challenge.
- Email confirmation required for new accounts. Password reset via recovery link.
- MFA: authenticator assurance level check (`aal2`) after sign-in.

## Protected routes

`src/routes/_authenticated/route.tsx` calls `supabase.auth.getUser()` in
`beforeLoad` and redirects to `/auth` if no user.

## Server auth

`requireSupabaseAuth` middleware (`src/integrations/supabase/auth-middleware.ts`)
validates the bearer JWT, extracts `userId` and `claims`, and creates a Supabase
client scoped to the user. Used by `getAccount`, `placeOrder`, `claimOrder`,
admin functions, assistant, deposits.

## Admin auth

- Separate login at `/admin/login`. Uses Supabase `signInWithPassword`.
- `getAdminIdentity` checks `has_role(user, 'admin')` in Postgres.
- `/admin/` route `beforeLoad` redirects non-admins to `/admin/login`.
- All admin server functions call `assertAdmin(context)` before acting.
- Admin password reset at `/admin/reset-password`.

## Auth link bridge

`__root.tsx` forwards Supabase auth mails (signup confirmation, password
recovery) from the Lovable preview host to the public app origin, so tokens do
not strand in the editor preview. Controlled by `VITE_APP_ORIGIN`.