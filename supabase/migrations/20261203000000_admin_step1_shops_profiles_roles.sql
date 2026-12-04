create type public.app_role as enum ('admin', 'worker');

-- ---------------------------------------------------------------- shops
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  kind text not null default 'branch' check (kind in ('main', 'branch')),
  location text not null default '' check (char_length(location) <= 200),
  phone text not null default '' check (char_length(phone) <= 40),
  opening_cash numeric(14,2) not null default 0 check (opening_cash >= 0),
  opening_float numeric(14,2) not null default 0 check (opening_float >= 0),
  opening_till numeric(14,2) not null default 0 check (opening_till >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, update on public.shops to authenticated;
grant all on public.shops to service_role;
alter table public.shops enable row level security;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  email text not null,
  shop_id uuid references public.shops(id) on delete set null,
  active boolean not null default true,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_shop_id_idx on public.profiles (shop_id);

grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- ---------------------------------------------------------------- user_roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);

grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

-- ---------------------------------------------------------------- audit_log
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null check (char_length(action) between 1 and 80),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_created_at_idx on public.audit_log (created_at desc);

grant select, insert on public.audit_log to authenticated;
grant all on public.audit_log to service_role;
alter table public.audit_log enable row level security;

-- ---------------------------------------------------------------- helper functions
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;

-- The shop of the signed-in person, or null when the account is turned off.
create or replace function public.current_shop_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select shop_id from public.profiles where id = auth.uid() and active
$$;

-- Called by the app right after a person sets their own new password.
create or replace function public.complete_password_change()
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles set must_change_password = false where id = auth.uid()
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger shops_set_updated_at before update on public.shops
  for each row execute function public.set_updated_at();
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
revoke execute on function public.current_shop_id() from public, anon;
grant execute on function public.current_shop_id() to authenticated, service_role;
revoke execute on function public.complete_password_change() from public, anon;
grant execute on function public.complete_password_change() to authenticated;

-- ---------------------------------------------------------------- policies
create policy "Admin sees all shops, workers see their own shop"
on public.shops for select to authenticated
using (
  (select public.has_role((select auth.uid()), 'admin'))
  or id = (select public.current_shop_id())
);

create policy "Admin edits shops"
on public.shops for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "People see their own profile, admin sees all"
on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or (select public.has_role((select auth.uid()), 'admin'))
);

create policy "Admin edits profiles"
on public.profiles for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "People see their own role, admin sees all"
on public.user_roles for select to authenticated
using (
  user_id = (select auth.uid())
  or (select public.has_role((select auth.uid()), 'admin'))
);

create policy "Admin reads the activity log"
on public.audit_log for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Admin writes activity log entries as themselves"
on public.audit_log for insert to authenticated
with check (
  actor_id = (select auth.uid())
  and (select public.has_role((select auth.uid()), 'admin'))
);

-- ---------------------------------------------------------------- the three shops
insert into public.shops (name, kind, location, sort_order) values
  ('Levyous Food Store – Marram', 'main', 'Marram area, Solai, Nakuru County', 1),
  ('Branch 1', 'branch', '', 2),
  ('Branch 2', 'branch', '', 3);