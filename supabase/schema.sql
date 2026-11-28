-- Library schema for Contrasentido book-lending feature.
-- Canonical head state: tables, triggers, RLS, policies, role grants.
-- Run this in the Supabase SQL editor on a fresh project, then insert
-- yourself into `admins` (see bottom of file).
--
-- Going forward, do NOT edit the live DB directly. Apply changes as
-- migrations via Supabase MCP so they get tracked in pg's migration
-- history, then update this file to reflect the new head state.

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

-- Auto-create a profile row whenever a new auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- admins ----------
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ---------- books ----------
create table public.books (
  id bigserial primary key,
  title text not null,
  author text,
  publisher text,
  isbn text,
  cover_url text,
  description text,
  status text not null default 'available'
    check (status in ('available', 'loaned', 'unavailable')),
  added_at timestamptz not null default now()
);

-- ---------- loans ----------
create table public.loans (
  id bigserial primary key,
  book_id bigint not null references public.books(id) on delete cascade,
  borrower_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'requested'
    check (status in ('requested', 'approved', 'declined', 'returned')),
  message text,
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  returned_at timestamptz
);

create index loans_borrower_idx on public.loans(borrower_id);
create index loans_book_idx on public.loans(book_id);

-- ---------- book_comments ----------
create table public.book_comments (
  id bigserial primary key,
  book_id bigint not null references public.books(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index book_comments_book_idx on public.book_comments(book_id);

-- Keep `books.status` in sync with loan state.
create or replace function public.sync_book_status()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (tg_op = 'INSERT' or tg_op = 'UPDATE') and new.status = 'approved' then
    update public.books set status = 'loaned' where id = new.book_id;
  elsif tg_op = 'UPDATE' and old.status = 'approved' and new.status in ('returned', 'declined') then
    update public.books set status = 'available' where id = new.book_id;
  end if;
  return new;
end;
$$;

create trigger loans_sync_book_status
  after insert or update on public.loans
  for each row execute function public.sync_book_status();

-- ---------- Loan request notification (Telegram) ----------
-- Posts a message to a Telegram chat whenever a loan is requested.
-- Needs pg_net (async HTTP) and a Vault secret named `telegram_bot_token`,
-- created in Dashboard → Project Settings → Vault; it is never stored in this repo.
-- Replace <telegram-chat-id> with the real chat id when setting up a new project.
-- (pg_net lives in `public` here; it doesn't support moving schemas afterwards.)
create extension if not exists pg_net;

create or replace function public.notify_loan_request()
returns trigger
language plpgsql
security definer
set search_path = public, auth, vault, net, extensions
as $$
declare
  v_name  text;
  v_email text;
  v_title text;
  v_token text;
begin
  select full_name into v_name  from public.profiles where id = NEW.borrower_id;
  select email     into v_email from auth.users   where id = NEW.borrower_id;
  select title     into v_title from public.books where id = NEW.book_id;
  select decrypted_secret into v_token
    from vault.decrypted_secrets where name = 'telegram_bot_token';

  perform net.http_post(
    url := 'https://api.telegram.org/bot' || v_token || '/sendMessage',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object(
      'chat_id', '<telegram-chat-id>',
      'text', 'Nuevo pedido de libro' || E'\n' ||
              'Usuario: ' || coalesce(v_name, 'sin nombre') || E'\n' ||
              'Email: '   || coalesce(v_email, 'sin email') || E'\n' ||
              'Libro: '   || coalesce(v_title, 'desconocido')
    ),
    timeout_milliseconds := 15000
  );
  return NEW;
end;
$$;

create trigger on_loan_request
  after insert on public.loans
  for each row execute function public.notify_loan_request();

-- ---------- Row Level Security ----------
alter table public.profiles       enable row level security;
alter table public.admins         enable row level security;
alter table public.books          enable row level security;
alter table public.loans          enable row level security;
alter table public.book_comments  enable row level security;

-- Helper: is the calling user an admin?
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- profiles
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- admins (readable so client can check; writable only by existing admins)
create policy "admins: read" on public.admins
  for select to authenticated using (true);
create policy "admins: admin writes" on public.admins
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- books (open to everyone, including anonymous visitors; only admins mutate)
create policy "books: read" on public.books
  for select to anon, authenticated using (true);
create policy "books: admin writes" on public.books
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- loans
create policy "loans: read own or admin" on public.loans
  for select to authenticated using (borrower_id = auth.uid() or public.is_admin());

create policy "loans: borrower inserts own request" on public.loans
  for insert to authenticated
  with check (borrower_id = auth.uid() and status = 'requested');

-- Borrower can cancel their own pending request; admin can change anything.
create policy "loans: borrower cancel or admin update" on public.loans
  for update to authenticated
  using (public.is_admin() or (borrower_id = auth.uid() and status = 'requested'))
  with check (public.is_admin() or (borrower_id = auth.uid() and status in ('requested', 'declined')));

-- book_comments
-- Any signed-in user can read all comments and post their own.
-- Comments are append-only: the absence of an UPDATE policy makes edits impossible.
create policy "book_comments: read" on public.book_comments
  for select to authenticated using (true);

create policy "book_comments: author inserts own" on public.book_comments
  for insert to authenticated
  with check (author_id = auth.uid());

create policy "book_comments: author or admin deletes" on public.book_comments
  for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

-- ---------- Role grants ----------
-- RLS layers on top of GRANTs. The standard Supabase defaults didn't apply
-- to these tables, so grants must be issued explicitly.

grant usage on schema public to anon, authenticated;

-- authenticated: full data access on every public table; RLS policies above
-- restrict which rows the role can actually see or modify.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select, update on all sequences in schema public to authenticated;

-- Functions: not part of the public API. Trigger functions don't need EXECUTE to
-- fire, so nobody gets it; is_admin() is called by authenticated RLS policies.
-- (Postgres grants EXECUTE to PUBLIC by default, hence the explicit revokes.)
revoke execute on function public.handle_new_user()     from public, anon, authenticated;
revoke execute on function public.notify_loan_request() from public, anon, authenticated;
revoke execute on function public.sync_book_status()    from public, anon, authenticated;
revoke execute on function public.is_admin()            from public, anon;
grant  execute on function public.is_admin()            to authenticated;

-- anon: read-only access to the tables explicitly opened for public browse.
-- (The book_comments grant is dormant because its RLS policy still restricts
-- to authenticated; remove it or open the policy if anon comments are wanted.)
grant select on public.books to anon;
grant select on public.book_comments to anon;

-- Default privileges so future tables created by this role inherit the same grants.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select, update on sequences to authenticated;
alter default privileges in schema public
  grant execute on functions to authenticated;
-- ^ New functions are still callable by signed-in users via /rest/v1/rpc/;
--   revoke per function when that isn't intended (as above).

-- ---------- Bootstrap ----------
-- After you sign in once via the app, find your user id in Auth → Users and run:
--   insert into public.admins (user_id) values ('<your-uuid>');
