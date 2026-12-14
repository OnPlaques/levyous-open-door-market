-- Phone notifications for the owner, a nightly Eagle's Eye digest, and staff sign-up with approval.

-- ============================================================================
-- 1. STAFF SIGN-UP: new accounts wait for the owner. The owner account is locked.
-- ============================================================================
alter table public.profiles add column if not exists pending boolean not null default false;

create or replace function public.protect_owner_roles()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.role = 'admin' and exists (select 1 from public.user_roles where role = 'admin') then
      raise exception 'The owner account cannot be added or changed.';
    end if;
    return new;
  elsif tg_op = 'UPDATE' then
    if old.role = 'admin' or new.role = 'admin' then
      raise exception 'The owner account cannot be added or changed.';
    end if;
    return new;
  else
    if old.role = 'admin' then
      raise exception 'The owner account cannot be removed.';
    end if;
    return old;
  end if;
end;
$$;

drop trigger if exists protect_owner_roles on public.user_roles;
create trigger protect_owner_roles
  before insert or update or delete on public.user_roles
  for each row execute function public.protect_owner_roles();

create or replace function public.protect_owner_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if public.has_role(old.id, 'admin') then
      raise exception 'The owner account cannot be removed.';
    end if;
    return old;
  end if;
  if public.has_role(new.id, 'admin') and (new.active = false or new.pending = true) then
    raise exception 'The owner account cannot be turned off.';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_owner_profile on public.profiles;
create trigger protect_owner_profile
  before update or delete on public.profiles
  for each row execute function public.protect_owner_profile();

-- ============================================================================
-- 2. PUSH NOTIFICATIONS
-- ============================================================================
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 2000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

grant select, insert, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
alter table public.push_subscriptions enable row level security;

drop policy if exists "Owner sees own phones" on public.push_subscriptions;
create policy "Owner sees own phones" on public.push_subscriptions for select to authenticated
using (user_id = (select auth.uid()) and (select public.has_role((select auth.uid()), 'admin')));

drop policy if exists "Owner adds own phone" on public.push_subscriptions;
create policy "Owner adds own phone" on public.push_subscriptions for insert to authenticated
with check (user_id = (select auth.uid()) and (select public.has_role((select auth.uid()), 'admin')));

drop policy if exists "Owner removes own phone" on public.push_subscriptions;
create policy "Owner removes own phone" on public.push_subscriptions for delete to authenticated
using (user_id = (select auth.uid()));

-- Private settings: only the server can read or write them.
create table if not exists public.push_config (
  id boolean primary key default true check (id),
  notify_url text not null default '',
  digest_url text not null default '',
  public_key text,
  private_jwk jsonb,
  digest_sent_on date
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
grant all on public.push_config to service_role;

insert into public.push_config (id, notify_url, digest_url)
values (
  true,
  'https://levyous-open-door-market.melvinsingi122.workers.dev/api/notify',
  'https://levyous-open-door-market.melvinsingi122.workers.dev/api/digest'
)
on conflict (id) do nothing;

-- One row per thing worth telling the owner about.
create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid references public.shops(id) on delete cascade,
  actor_id uuid,
  kind text not null,
  body text not null,
  url text not null default '/app/activity',
  created_at timestamptz not null default now(),
  notified_at timestamptz
);
create index if not exists activity_events_created_idx on public.activity_events (created_at desc);
alter table public.activity_events enable row level security;
revoke all on public.activity_events from anon, authenticated;
grant all on public.activity_events to service_role;

do $$
begin
  create extension if not exists pg_net with schema extensions;
exception when others then
  raise notice 'pg_net could not be enabled (%). Enable it in Database > Extensions.', sqlerrm;
end $$;

-- Records the event and asks the website to send the notification. Never blocks the worker's save.
create or replace function public.queue_activity(
  _shop uuid, _actor uuid, _kind text, _body text, _url text
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  _id uuid;
  _target text;
begin
  if _actor is not null and public.has_role(_actor, 'admin') then
    return;
  end if;
  insert into public.activity_events (shop_id, actor_id, kind, body, url)
  values (_shop, _actor, _kind, _body, _url)
  returning id into _id;
  select notify_url into _target from public.push_config limit 1;
  if coalesce(_target, '') = '' then
    return;
  end if;
  perform net.http_post(
    url := _target,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object('event_id', _id)
  );
exception when others then
  return;
end;
$$;
revoke execute on function public.queue_activity(uuid, uuid, text, text, text) from public, anon, authenticated;

create or replace function public.ksh(_n numeric)
returns text
language sql
immutable
as $$ select 'KSh ' || trim(to_char(round(coalesce(_n, 0)), 'FM999,999,999,999')) $$;

-- ---- from the activity log: closed days, money sent to the owner, notes asking to unblock
create or replace function public.notify_from_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _shop uuid;
begin
  begin
    _shop := nullif(new.details ->> 'shop_id', '')::uuid;
  exception when others then
    _shop := null;
  end;
  if new.action = 'record.submitted' then
    perform public.queue_activity(
      _shop, new.actor_id, 'closed',
      'Closed the day. Cash ' || public.ksh((new.details ->> 'closing_cash')::numeric)
        || ' · Float ' || public.ksh((new.details ->> 'closing_float')::numeric)
        || ' · Till ' || public.ksh((new.details ->> 'closing_till')::numeric),
      '/app/records'
    );
  elsif new.action = 'funds.sent' then
    perform public.queue_activity(
      _shop, new.actor_id, 'funds',
      'Sent you ' || public.ksh((new.details ->> 'amount')::numeric) || '. Waiting for you to confirm.',
      '/app/approvals'
    );
  elsif new.action = 'unlock.requested' then
    perform public.queue_activity(
      _shop, new.actor_id, 'unlock', 'Asked you to open a blocked workspace.', '/app/approvals'
    );
  end if;
  return new;
exception when others then
  return new;
end;
$$;
drop trigger if exists notify_from_audit on public.audit_log;
create trigger notify_from_audit after insert on public.audit_log
  for each row execute function public.notify_from_audit();

-- ---- a day started, stock added, money moved between accounts
create or replace function public.notify_record_started()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.queue_activity(new.shop_id, new.created_by, 'started', 'Started today''s record.', '/app/records');
  return new;
exception when others then
  return new;
end;
$$;
drop trigger if exists notify_record_started on public.daily_records;
create trigger notify_record_started after insert on public.daily_records
  for each row execute function public.notify_record_started();

create or replace function public.notify_stock_added()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _shop uuid;
begin
  select shop_id into _shop from public.daily_records where id = new.daily_record_id;
  perform public.queue_activity(
    _shop, new.created_by, 'stock',
    'Added stock: ' || left(coalesce(nullif(new.description, ''), new.supplier, 'purchase'), 60)
      || ' (' || public.ksh(new.amount) || ', paid from ' || new.paid_from || ')',
    '/app/records'
  );
  return new;
exception when others then
  return new;
end;
$$;
drop trigger if exists notify_stock_added on public.stock_purchases;
create trigger notify_stock_added after insert on public.stock_purchases
  for each row execute function public.notify_stock_added();

create or replace function public.notify_transfer_made()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _shop uuid;
begin
  select shop_id into _shop from public.daily_records where id = new.daily_record_id;
  perform public.queue_activity(
    _shop, new.created_by, 'transfer',
    'Moved ' || public.ksh(new.amount) || ' from ' || new.from_account || ' to ' || new.to_account,
    '/app/records'
  );
  return new;
exception when others then
  return new;
end;
$$;
drop trigger if exists notify_transfer_made on public.transfers;
create trigger notify_transfer_made after insert on public.transfers
  for each row execute function public.notify_transfer_made();

-- ---- a new staff account waiting for approval
create or replace function public.notify_staff_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.pending then
    perform public.queue_activity(
      null, null, 'signup',
      'New staff account waiting for your approval: ' || new.full_name, '/app/workers'
    );
  end if;
  return new;
exception when others then
  return new;
end;
$$;
drop trigger if exists notify_staff_signup on public.profiles;
create trigger notify_staff_signup after insert on public.profiles
  for each row execute function public.notify_staff_signup();

-- ============================================================================
-- 3. NIGHTLY EAGLE'S EYE DIGEST at 21:30 Nairobi time (18:30 UTC)
-- ============================================================================
do $$
begin
  create extension if not exists pg_cron;
exception when others then
  raise notice 'pg_cron could not be enabled (%). Enable it in Database > Extensions, then run this file again.', sqlerrm;
end $$;

do $$
begin
  begin
    perform cron.unschedule('levyous-eagle-eye-digest');
  exception when others then
    null;
  end;
  perform cron.schedule(
    'levyous-eagle-eye-digest',
    '30 18 * * *',
    $cron$
      select net.http_post(
        url := (select digest_url from public.push_config limit 1),
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := '{}'::jsonb
      )
    $cron$
  );
exception when others then
  raise notice 'The nightly digest could not be scheduled: %', sqlerrm;
end $$;
