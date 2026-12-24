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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All signed-in screens live under `src/routes/_authenticated/_app/` (shell with navigation); only `/`, `/auth`, `/reset-password` and the policy pages (`/terms`, `/privacy`, `/guidelines`, static text, no data) are public. Why: every table policy is `TO authenticated`, so nothing renders for signed-out visitors.
- Data access goes through `src/lib/api.ts` with the browser client so RLS decides access; privileged changes (admin actions, onboarding, view counting, counters) are Postgres functions or triggers, never client-side math. Why: members must not be able to edit counts, roles, status or settings.
- Tables use column-level INSERT/UPDATE grants; add a new user-writable column to the grant in the same migration. Why: without it the write fails with "permission denied".
- Uploaded media sits in the private `media` bucket; rows store `storage:media/<path>` and every query result passes through `signMedia()` before rendering. Why: the workspace blocks public buckets.
- Sample rows carry `is_sample = true` and are hidden when the `sample_content_enabled` setting is off; never count them in admin totals. Why: demo data must stay separable from real data.
- The app name comes from `admin_settings.brand_name` via `useBrand()`; `DEFAULT_BRAND` is only the server-render fallback. Why: the owner renames the app from the admin screen.
- Colours on top of video use the `on-media`, `scrim` and `stage` tokens. Why: video overlays stay dark in both themes.
- Phase status and what each later phase waits on is in `roadmap.md`.
- Every coin or earnings change goes through the `_ledger()` Postgres function with a unique idempotency key; `wallets` balances and `wallet_transactions` are never written directly, and ledger rows cannot be updated or deleted. Why: immutable, race-safe accounting.
- Purchased/bonus coins and creator earnings are separate wallet buckets; earnings start pending and only admin approval makes them withdrawable. Why: purchased coins must never become withdrawable money.
- Only trusted server code (service role) may call `_fulfil_payment`, `_begin_refund`, `_finish_refund`, `_mark_payment_failed`; a payment is fulfilled only after the provider confirms it. Why: the browser must never mark a purchase paid.
- Money amounts are integers: rupees in paise, coins as whole numbers; rates and limits live in `admin_settings` and are never hard-coded. Why: the owner configures prices and revenue share.
- Checkout buttons stay disabled (`PAYMENTS_READY = false` in wallet/membership routes) until a payment provider is connected. Why: no simulated payments.


- Calling billing is verified against LiveKit room presence in authenticated server functions; only service-role code calls `_call_sync`, and all member data access stays in `api.ts`. Why: browser claims must not start billing or modify balances.
- Screens without saved data yet read `src/lib/preview-data.ts` and show `<PreviewNotice />`; when a feature gets real tables, move its reads to `api.ts` and remove its sample data and notice. Why: example content must never look like real member activity.
