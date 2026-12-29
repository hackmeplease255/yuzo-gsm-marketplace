# Development rules

1. Read `AI_CONTEXT.md` first, then the relevant `docs/` file.
2. Keep service-page code/styles/data/logic/types inside
   `src/components/marketplace/service-pages/`. Route integration stays minimal.
3. Do not add or edit `supabase/migrations/` or `drizzle/`. Ask Lovable.
4. Do not edit files whose header says they are automatically generated.
5. Keep model calls on Lovable's gateway; keep `LOVABLE_API_KEY` out of browser code.
6. Keep imagery in asset pointer files and semantic visual tokens in `styles.css`.
7. Keep roles separate from editable profiles; every admin action must pass
   database authorization.
8. Wallet writes and order transitions use authenticated, row-locked PostgreSQL
   functions; never edit balances or payment statuses from the client.
9. Never expose secrets in the repo or chat.
10. Do not rebuild working features; make focused changes.
11. Run typecheck (`bun x tsc --noEmit`) and build (`bun run build`) after
    code changes.
12. Verify UI in the browser at desktop, tablet and mobile widths.
13. Do not deploy, push or change production data unless the user asks.
14. Do not weaken tests or hide errors to make checks pass.