# Authentication

## Customer auth

- Supabase Auth via `@supabase/supabase-js`. Browser client in
  `src/integrations/supabase/client.ts` (generated, uses preview storage broker).
- `SessionProvider` (`src/components/marketplace/login/session.tsx`) subscribes
  to `onAuthStateChange`, exposes `user`, `ready`, `recovery`, `signOut`.
- Customer auth UI lives in `src/components/marketplace/login/auth-experience/`:
  - `AuthExperience.tsx` — orchestrates login, registration wizard, Google OAuth,
    MFA, success overlay and post-auth navigation.
  - `forms/LoginForm.tsx`, `forms/RegistrationWizard.tsx`.
  - `components/AuthModal.tsx`, `AuthSuccessScreen.tsx`, `AuthArtwork.tsx`,
    `AuthFormField.tsx`, `AuthStepIndicator.tsx`, `GoogleMark.tsx`,
    `RevealButton.tsx`; `data.ts`, `types.ts`, `styles/*.module.css`,
    `assets/auth-artwork.webp`.
  - `auth-dialog.tsx` hosts the modal used by service pages/quick order;
    `auth-form.tsx`, `mfa-challenge.tsx`, `two-factor.tsx` and
    `auth-service.ts` provide supporting flows.
- Email confirmation required for new accounts. Password reset via recovery link.
- MFA: authenticator assurance level check (`aal2`) after sign-in.
- Identity display name/email come from real user metadata/profile via
  `login/auth-identity.ts` (`resolveDisplayName`, `identityFromUser`,
  `maskEmail`).

## Login success confirmation

After an explicit successful authentication only (email/password sign-in,
registration with an immediate session, MFA verification, or Google OAuth
callback with a fresh marker) `AuthSuccessScreen` is shown full-screen:

- Dark navy/blue gradient with gold outlined circular checkmark, soft glow and
  smooth entrance animation plus progress bar.
- Displays the real customer name and masked email (for example
  `j***@example.com`).
- Stays for `AUTH_SUCCESS_DURATION_MS = 2600` ms, then navigates to the resolved
  destination. A toast ("Signed in successfully.") accompanies it.
- Rendered through `createPortal(..., document.body)` so it covers the Radix
  auth modal portal when sign-in happens inside the service-page dialog.
- Never shown on failed attempts (inline form error only) or ordinary session
  restoration/already-signed-in redirects.

## Post-login redirect

Helpers live in `src/components/marketplace/login/redirect.ts`:

- Default destination is the marketplace landing page `/` (not the profile or
  dashboard). Profile remains reachable from the account menu.
- `validateReturnTo` accepts only same-origin, in-app paths up to 2048 chars.
  Allowed prefixes: `/dashboard`, `/orders`, `/wallet`, `/transactions`,
  `/profile`, `/invoices`, `/referral`, `/reseller-api`, `/assistant`,
  `/support`, `/imei`, `/licenses`, `/rental`, `/services`, `/icloud-checker`,
  `/demo` (plus `/`). It rejects auth entry paths (`/auth`, `/register`,
  `/forgot-password`, `/reset-password`), `/admin`, `/api`, `/login`, `/logout`,
  `/signout`, unknown paths, protocol-relative/absolute URLs, backslashes and
  control characters. `resolveAuthDestination` falls back to `/`.
- Guests hitting a protected route are redirected to
  `/auth?returnTo=<path>`; after sign-in they return to that path.
- On service pages, a guest clicking an order action opens the auth modal with
  `returnTo=/services/<slug>`; after sign-in the dialog closes and the customer
  stays on the same service page.
- Supabase OAuth `redirectTo`/`emailRedirectTo` stay `${window.location.origin}/auth`.
  The intended `returnTo` is carried through OAuth in `sessionStorage` under
  `tfx.auth.oauth-intent.v1` (15-minute TTL, consumed once on return, cleared on
  provider error or failed start).

## Protected routes

`src/routes/_authenticated/route.tsx` calls `supabase.auth.getUser()` in
`beforeLoad` and redirects to `/auth` (with validated `returnTo`) if no user.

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
