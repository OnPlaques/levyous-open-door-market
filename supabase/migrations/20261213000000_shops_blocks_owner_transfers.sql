-- 1. The owner can add and delete shops (the main shop can never be deleted).
grant insert, delete on public.shops to authenticated;

create policy "Admin adds shops"
  on public.shops for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin') and kind = 'branch');

create policy "Admin deletes branch shops"
  on public.shops for delete to authenticated
  using (public.has_role(auth.uid(), 'admin') and kind <> 'main');

-- 2. Notes sent by a blocked worker, read and decided by the owner.
create table public.unlock_requests (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  requested_by uuid not null,
  week_start date not null default (date_trunc('week', now() at time zone 'Africa/Nairobi'))::date,
  note text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_reply text not null default '' check (char_length(admin_reply) <= 1000),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index unlock_requests_shop_idx on public.unlock_requests (shop_id, week_start);

grant select, insert on public.unlock_requests to authenticated;
grant update (status, admin_reply) on public.unlock_requests to authenticated;
grant all on public.unlock_requests to service_role;
alter table public.unlock_requests enable row level security;

create policy "Owner sees all notes, workers see their own shop"
  on public.unlock_requests for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or shop_id = public.current_shop_id());

create policy "Workers send a note for their own shop"
  on public.unlock_requests for insert to authenticated
  with check (requested_by = auth.uid() and shop_id = public.current_shop_id() and status = 'pending');

create policy "Owner decides on notes"
  on public.unlock_requests for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- A note must have at least 300 words, and only one can wait for an answer at a time.
create or replace function public.unlock_request_before()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(array_length(regexp_split_to_array(btrim(new.note), '\s+'), 1), 0) < 300 then
      raise exception 'NOTE_TOO_SHORT';
    end if;
    if char_length(new.note) > 12000 then
      raise exception 'NOTE_TOO_LONG';
    end if;
    if exists (select 1 from public.unlock_requests where shop_id = new.shop_id and status = 'pending') then
      raise exception 'NOTE_ALREADY_WAITING';
    end if;
  elsif new.status is distinct from old.status then
    new.decided_by := auth.uid();
    new.decided_at := now();
  end if;
  return new;
end;
$$;
create trigger unlock_requests_before before insert or update on public.unlock_requests
  for each row execute function public.unlock_request_before();

-- 3. Missed days. Every day counts. Two days in a week without submitted figures blocks the shop's workspace
-- until the owner approves a note for that week. Counting starts on 14 Dec 2026 so nobody is blocked for the past.
create or replace function public.missed_days_this_week(_shop uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer
  from generate_series(
    greatest(
      date_trunc('week', now() at time zone 'Africa/Nairobi')::date,
      date '2026-12-14',
      (select (s.created_at at time zone 'Africa/Nairobi')::date + 1 from public.shops s where s.id = _shop)
    ),
    (now() at time zone 'Africa/Nairobi')::date - 1,
    interval '1 day'
  ) as d
  where not exists (
    select 1 from public.daily_records r
    where r.shop_id = _shop and r.record_date = d::date and r.status = 'submitted'
  )
$$;

create or replace function public.workspace_blocked(_shop uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when _shop is null then false
    when public.has_role(auth.uid(), 'admin') then false
    else public.missed_days_this_week(_shop) >= 2
      and not exists (
        select 1 from public.unlock_requests u
        where u.shop_id = _shop
          and u.status = 'approved'
          and u.week_start = date_trunc('week', now() at time zone 'Africa/Nairobi')::date
      )
  end
$$;

grant execute on function public.missed_days_this_week(uuid) to authenticated;
grant execute on function public.workspace_blocked(uuid) to authenticated;

-- 4. Money sent to the owner. The worker records it, the owner confirms it arrived.
create table public.owner_transfers (
  id uuid primary key default gen_random_uuid(),
  daily_record_id uuid not null references public.daily_records(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  source text not null check (source in ('cash', 'float', 'till')),
  method text not null default '' check (char_length(method) <= 80),
  note text not null default '' check (char_length(note) <= 300),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  admin_note text not null default '' check (char_length(admin_note) <= 300),
  created_by uuid,
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index owner_transfers_record_idx on public.owner_transfers (daily_record_id);
create index owner_transfers_status_idx on public.owner_transfers (status, created_at desc);

grant select, insert, delete on public.owner_transfers to authenticated;
grant update (status, admin_note) on public.owner_transfers to authenticated;
grant all on public.owner_transfers to service_role;
alter table public.owner_transfers enable row level security;

create policy "Funds sent are seen by the owner and the shop"
  on public.owner_transfers for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or shop_id = public.current_shop_id());

create policy "Funds sent are added while the day is open"
  on public.owner_transfers for insert to authenticated
  with check (
    status = 'pending'
    and exists (
      select 1 from public.daily_records r
      where r.id = daily_record_id and r.shop_id = owner_transfers.shop_id and r.status = 'open'
        and (public.has_role(auth.uid(), 'admin') or r.shop_id = public.current_shop_id())
    )
  );

create policy "Funds sent can be removed while still waiting"
  on public.owner_transfers for delete to authenticated
  using (
    status = 'pending'
    and exists (
      select 1 from public.daily_records r
      where r.id = daily_record_id and r.status = 'open'
        and (public.has_role(auth.uid(), 'admin') or r.shop_id = public.current_shop_id())
    )
  );

create policy "Owner confirms or rejects funds sent"
  on public.owner_transfers for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

create or replace function public.owner_transfer_before()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    new.decided_by := auth.uid();
    new.decided_at := now();
  end if;
  return new;
end;
$$;
create trigger owner_transfers_before before update on public.owner_transfers
  for each row execute function public.owner_transfer_before();

-- 5. Blocked workspaces cannot add or change anything (the owner is never blocked).
create policy "Blocked workspace: no closing changes"
  on public.daily_records as restrictive for update to authenticated
  using (not public.workspace_blocked(shop_id))
  with check (not public.workspace_blocked(shop_id));

create policy "Blocked workspace: no stock purchases"
  on public.stock_purchases as restrictive for insert to authenticated
  with check (not public.workspace_blocked(
    (select r.shop_id from public.daily_records r where r.id = daily_record_id)));

create policy "Blocked workspace: no transfers"
  on public.transfers as restrictive for insert to authenticated
  with check (not public.workspace_blocked(
    (select r.shop_id from public.daily_records r where r.id = daily_record_id)));

create policy "Blocked workspace: no funds sent"
  on public.owner_transfers as restrictive for insert to authenticated
  with check (not public.workspace_blocked(shop_id));

-- 6. Everything above leaves a line in the activity log.
create or replace function public.log_workflow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'unlock_requests' then
    if tg_op = 'INSERT' then
      insert into public.audit_log (actor_id, action, details)
      values (auth.uid(), 'unlock.requested', jsonb_build_object(
        'request_id', new.id, 'shop_id', new.shop_id,
        'words', array_length(regexp_split_to_array(btrim(new.note), '\s+'), 1)));
    elsif new.status is distinct from old.status then
      insert into public.audit_log (actor_id, action, details)
      values (auth.uid(), 'unlock.' || new.status, jsonb_build_object(
        'request_id', new.id, 'shop_id', new.shop_id, 'worker_id', new.requested_by));
    end if;
  else
    if tg_op = 'INSERT' then
      insert into public.audit_log (actor_id, action, details)
      values (auth.uid(), 'funds.sent', jsonb_build_object(
        'transfer_id', new.id, 'shop_id', new.shop_id, 'amount', new.amount, 'source', new.source));
    elsif new.status is distinct from old.status then
      insert into public.audit_log (actor_id, action, details)
      values (auth.uid(), 'funds.' || new.status, jsonb_build_object(
        'transfer_id', new.id, 'shop_id', new.shop_id, 'amount', new.amount, 'worker_id', new.created_by));
    end if;
  end if;
  return null;
end;
$$;
create trigger unlock_requests_log after insert or update on public.unlock_requests
  for each row execute function public.log_workflow();
create trigger owner_transfers_log after insert or update on public.owner_transfers
  for each row execute function public.log_workflow();
