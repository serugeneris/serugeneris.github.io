# Supabase setup

## Fresh install

1. Create a project at https://supabase.com (free tier is fine).
2. SQL Editor → paste `schema.sql` → Run.
3. Project Settings → API: copy `Project URL` and `anon public` key.
4. Locally: copy `.env.local.example` to `.env.local` and fill them in.
5. For deploys: add the same two values as repo secrets
   (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) under
   Settings → Secrets and variables → Actions.
6. Authentication → URL Configuration:
   - Site URL: `https://contrasentido.ar`
   - Redirect URLs: `https://contrasentido.ar/**`, `https://www.contrasentido.ar/**`,
     `http://localhost:3000/**`
7. Authentication → Sign In / Providers: enable Google (the only sign-in method the app offers).
8. Optional, for Telegram alerts on new loan requests: Project Settings → Vault →
   add a secret named `telegram_bot_token`, and put your chat id in
   `notify_loan_request()` (see `schema.sql`).
9. Sign in once via `/books/login`, then find your user id under Authentication → Users and run:
   `insert into public.admins (user_id) values ('<your-user-id>');`

The free tier pauses projects after about a week without activity. There is
no keep-alive workflow in this repo, so the project will pause unless something
else touches it; unpause it from the Supabase dashboard if `/books/` goes down.

## Changing the schema

Do **not** edit the live DB directly via the SQL editor — those changes
bypass Supabase's migration tracker.

Apply changes through the Supabase MCP (`apply_migration`) so they show up
in `supabase_migrations.schema_migrations`, then update `schema.sql` to
match the new head state.

`seed-library.sql` is data, not schema, and is kept separate.
