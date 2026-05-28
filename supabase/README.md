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
   - Site URL: `https://serugeneris.github.io`
   - Additional redirect URLs: `https://serugeneris.github.io/books/`,
     `http://localhost:3000/books/`
7. Sign in once via `/books/login`, then in the Supabase SQL editor:
   `insert into public.admins (user_id) values ('<your-uuid-from-Auth>>Users');`

## Changing the schema

Do **not** edit the live DB directly via the SQL editor — those changes
bypass Supabase's migration tracker.

Apply changes through the Supabase MCP (`apply_migration`) so they show up
in `supabase_migrations.schema_migrations`, then update `schema.sql` to
match the new head state.

`seed-library.sql` is data, not schema, and is kept separate.
