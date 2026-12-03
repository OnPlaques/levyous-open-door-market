# Data access

Every read and write to the backend goes through this folder. Screens import
from here and never talk to the backend client directly, so the backend can be
moved to another Supabase project without touching the screens.

- `session.ts` – who is signed in, sign in/out, change own password
- `shops.ts` – the three shops
- `workers.ts` – list of workers (read)
- `workers.functions.ts` – server-only worker actions (create, edit, reset
  password, turn off/on). These use the service key, which never reaches the browser.

Environment variables used:

- Browser: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- Server only: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
