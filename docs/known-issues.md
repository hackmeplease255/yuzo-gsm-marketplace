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