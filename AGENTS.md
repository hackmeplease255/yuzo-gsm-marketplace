<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Marketplace architecture
- Keep content in TanStack file routes and reusable UI in components/marketplace; the root owns the shared navigation, footer and session provider.
- Load catalogue and account reads through query options and server functions; protected account pages belong under _authenticated.
- Wallet writes and order transitions use authenticated, row-locked PostgreSQL functions; direct client edits to balances or payment statuses are forbidden.
- Keep roles separate from editable profiles; every admin action must pass database authorization, not just a hidden UI.
- Keep imagery in asset pointer files and semantic visual tokens in styles.css; this preserves deployability and one shared visual system.

## Project rules for agents
- Read `AI_CONTEXT.md` first, then `docs/` for detail.
- Keep all service-page code/styles/data/logic/types inside `src/components/marketplace/service-pages/`.
- Do not rebuild working features. Make focused changes.
- Run typecheck (`"$FREEBUFF_BUN" x tsc --noEmit`) and build (`"$FREEBUFF_BUN" run build`) after code changes.
- Do not deploy, push or change production data unless the user asks.
- Do not expose API keys, passwords, tokens or secrets in the repo or chat.
- Verify UI changes in the browser at desktop, tablet and mobile widths.