# Known issues

- No git repository in the working project folder; the clone lives in
  `TECHFIX-UNLOCKER-LIVE/` (older snapshot). Documentation was committed there.
- Legal policies are drafts marked for owner review before commercial launch.
- `drizzle/schema.ts` is intentionally blank (auto-generated).
- `src/integrations/supabase/*` generated files must not be edited.
- Assistant falls back to guide mode when `LOVABLE_API_KEY` is unset.
- Fimi Pay disabled unless `FIMIPAY_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY`
  are set.
- Maintenance mode fails open on network/transport errors.
- Order stats capped at 10,000 rows.
- Admin dashboard limits lists to 1,000 rows.
- Image generation not used; authentic logos only. No 3D artwork.
- Some reference details (exact 3D box) not reproduced.
- Repository-wide `npm run lint` reports ~19,900 pre-existing issues in legacy
  files; new customer-portal modules and changed routes pass scoped ESLint.
- Demo wallet view (`/demo?view=wallet`) logs a dev-only React hydration
  mismatch because sample transaction timestamps are generated at render time
  (relative `<time dateTime>` values differ between SSR and client). Real
  `/transactions` data is unaffected.
- Local `.env` has no live Fimi Pay credentials, so real payment initiation,
  verified webhook completion and duplicate-credit protection were verified by
  unit tests, demo payment states and configured/unavailable UI states with
  dummy process env only; no real funds were moved.
- The production QA account has 0 orders and 0 support tickets; order
  details/timeline/admin reply and ticket reply rendering were exercised with
  `/demo` sample data and unit tests without mutating production data.
- The brief success overlay stays 2.6 s; automated Edge screenshots of the
  overlay need animations finished/stretched, which is a QA-tooling artifact,
  not a product issue.
- No reference screenshot of the UnlockRapide login-success screen was
  available; the overlay was built from the provided design description.
- Add Balance is an inline `#add-balance` section on `/wallet`; there is no
  separate `/wallet/add` route.