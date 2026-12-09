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

## Project rules

- All shop content (contacts, hours, areas, retail and wholesale copy, events, school items) lives in `src/config/store.ts`; page components only render it. Why: the owner's details change often and must be edited in one place.
- Derive displayed opening hours from `STORE.hours` via helpers in `src/lib/store-hours.ts`, never hardcode them in markup. Why: the live open/closed badge and the printed hours must always agree.
- Build the school-order WhatsApp message and totals only in `src/lib/school-order.ts`; the school item catalogue (with nullable prices) lives in `src/config/store.ts`. Why: what the customer sees and what the shop receives must match, and unpriced items must never show a made-up price.
- Fonts are self-hosted from `@fontsource-variable/*` (imported in `src/styles.css`, preloaded in `src/routes/__root.tsx`); do not load fonts from a remote stylesheet. Why: remote fonts arrived late and made the text blink on load.
- Anything visible on first paint must render the same on the server and in the browser (no "loading…" text swapped in after load, no JavaScript-driven entrance animations). The only motion allowed on scroll is the CSS-only "open up" in `src/styles.css` (animation-timeline: view(), transform and a light fade, content fully visible without it), plus small zoom-on-hover for clickable tabs. Why: the owner wants the page to open without blinking, and also asked for content that opens as you scroll.
- The staff app lives under `src/routes/_authenticated/app*` with sign-in at `/auth`; the public shop website stays at `/`. Why: workers and the owner share one small app, separate from the customer page.
- All backend reads and writes go through `src/data/`; screens never import the backend client directly. Why: the owner will move the backend to their own Supabase project later.
- Privileged actions (creating workers, resetting passwords, turning accounts off) are server functions in `src/data/*.functions.ts` that check the admin role first and load the service-key client inside the handler. Why: the service key must never reach the browser; Edge Functions are not used on this stack.
- Roles live only in `user_roles` (checked with `has_role`), never on `profiles`. Why: a role column on the profile lets people promote themselves.
- The welcome quote is a constant in `src/lib/greeting.ts`; never add a setting, form or table that edits it. Why: the owner wants it fixed.
- Money typed by people is read with `parseMoney` and shown with `formatKsh` from `src/lib/money.ts`. Why: amounts must never be negative or blank, and always show as KSh.
