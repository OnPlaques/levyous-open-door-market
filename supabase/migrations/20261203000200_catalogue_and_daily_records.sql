-- ============================================================ website catalogue
create table public.catalogue_sections (
  section text primary key check (section in ('wholesale', 'school')),
  visible boolean not null default true,
  dirty boolean not null default false,
  published_items jsonb not null default '[]'::jsonb,
  published_visible boolean not null default true,
  published_at timestamptz,
  published_by uuid
);

grant select (section, published_items, published_visible, published_at)
  on public.catalogue_sections to anon;
grant select on public.catalogue_sections to authenticated;
grant update (visible) on public.catalogue_sections to authenticated;
grant all on public.catalogue_sections to service_role;
alter table public.catalogue_sections enable row level security;

create policy "Anyone can read the published catalogue"
on public.catalogue_sections for select to anon, authenticated
using (true);

create policy "Admin shows or hides a section"
on public.catalogue_sections for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.catalogue_items (
  id uuid primary key default gen_random_uuid(),
  section text not null references public.catalogue_sections(section),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  category text not null default '' check (char_length(category) <= 80),
  unit text not null default '' check (char_length(unit) <= 80),
  price numeric(12,2) check (price is null or price >= 0),
  available boolean not null default true,
  sort_order integer not null default 0,
  description text not null default '' check (char_length(description) <= 300),
  choices text not null default '' check (char_length(choices) <= 300),
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index catalogue_items_section_order_idx on public.catalogue_items (section, sort_order);

grant select, insert, update, delete on public.catalogue_items to authenticated;
grant all on public.catalogue_items to service_role;
alter table public.catalogue_items enable row level security;

create policy "Admin reads catalogue items"
on public.catalogue_items for select to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin adds catalogue items"
on public.catalogue_items for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin edits catalogue items"
on public.catalogue_items for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin removes catalogue items"
on public.catalogue_items for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

-- Any change to an item makes it a draft again and marks its section as changed.
create or replace function public.catalogue_item_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(current_setting('app.publishing', true), '') = '1' then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  if tg_op = 'DELETE' then
    update public.catalogue_sections set dirty = true where section = old.section and not dirty;
    return old;
  end if;
  new.status := 'draft';
  new.updated_at := now();
  update public.catalogue_sections set dirty = true where section = new.section and not dirty;
  return new;
end;
$$;
revoke execute on function public.catalogue_item_changed() from public, anon, authenticated;

create trigger catalogue_items_changed
before insert or update or delete on public.catalogue_items
for each row execute function public.catalogue_item_changed();

-- The list the website shows: available items only, in display order.
create or replace function public.catalogue_snapshot(_section text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', id, 'name', name, 'category', category, 'unit', unit,
        'price', price, 'description', description, 'choices', choices
      )
      order by sort_order, created_at, name, unit
    ),
    '[]'::jsonb
  )
  from public.catalogue_items
  where section = _section and available
$$;
revoke execute on function public.catalogue_snapshot(text) from public, anon, authenticated;

-- "Save and publish": makes the draft live and logs who changed what and when.
create or replace function public.publish_catalogue(_section text)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  _old jsonb;
  _new jsonb;
  _visible boolean;
  _now timestamptz := now();
  _added jsonb;
  _removed jsonb;
  _changed jsonb;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only the owner can publish';
  end if;
  select published_items, visible into _old, _visible
  from public.catalogue_sections where section = _section for update;
  if not found then
    raise exception 'Unknown section';
  end if;
  _new := public.catalogue_snapshot(_section);

  select coalesce(jsonb_agg(btrim((n->>'name') || ' ' || (n->>'unit'))), '[]'::jsonb) into _added
  from jsonb_array_elements(_new) n
  where not exists (select 1 from jsonb_array_elements(_old) o where o->>'id' = n->>'id');

  select coalesce(jsonb_agg(btrim((o->>'name') || ' ' || (o->>'unit'))), '[]'::jsonb) into _removed
  from jsonb_array_elements(_old) o
  where not exists (select 1 from jsonb_array_elements(_new) n where n->>'id' = o->>'id');

  select coalesce(jsonb_agg(btrim((n->>'name') || ' ' || (n->>'unit'))), '[]'::jsonb) into _changed
  from jsonb_array_elements(_new) n
  where exists (
    select 1 from jsonb_array_elements(_old) o where o->>'id' = n->>'id' and o <> n
  );

  perform set_config('app.publishing', '1', true);
  update public.catalogue_items set status = 'published'
  where section = _section and status = 'draft';
  perform set_config('app.publishing', '', true);

  update public.catalogue_sections
  set published_items = _new, published_visible = _visible, published_at = _now,
      published_by = auth.uid(), dirty = false
  where section = _section;

  insert into public.audit_log (actor_id, action, details)
  values (auth.uid(), 'catalogue.published', jsonb_build_object(
    'section', _section, 'items', jsonb_array_length(_new), 'visible', _visible,
    'added', _added, 'removed', _removed, 'changed', _changed
  ));
  return _now;
end;
$$;
revoke execute on function public.publish_catalogue(text) from public, anon;
grant execute on function public.publish_catalogue(text) to authenticated;

-- ============================================================ daily records
create table public.daily_records (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  record_date date not null,
  opening_cash numeric(14,2) not null check (opening_cash >= 0),
  opening_float numeric(14,2) not null check (opening_float >= 0),
  opening_till numeric(14,2) not null check (opening_till >= 0),
  closing_cash numeric(14,2) check (closing_cash is null or closing_cash >= 0),
  closing_float numeric(14,2) check (closing_float is null or closing_float >= 0),
  closing_till numeric(14,2) check (closing_till is null or closing_till >= 0),
  status text not null default 'open' check (status in ('open', 'submitted')),
  created_by uuid,
  submitted_by uuid,
  submitted_at timestamptz,
  unlocked_by uuid,
  unlocked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, record_date),
  check (
    status = 'open'
    or (closing_cash is not null and closing_float is not null and closing_till is not null)
  )
);
create index daily_records_date_idx on public.daily_records (record_date desc);

grant select on public.daily_records to authenticated;
grant update (closing_cash, closing_float, closing_till) on public.daily_records to authenticated;
grant all on public.daily_records to service_role;
alter table public.daily_records enable row level security;

create policy "Admin sees all records, workers see their own shop"
on public.daily_records for select to authenticated
using (
  (select public.has_role((select auth.uid()), 'admin'))
  or shop_id = (select public.current_shop_id())
);

create policy "Closing balances can change only while the day is open"
on public.daily_records for update to authenticated
using (
  status = 'open'
  and (
    (select public.has_role((select auth.uid()), 'admin'))
    or shop_id = (select public.current_shop_id())
  )
)
with check (
  status = 'open'
  and (
    (select public.has_role((select auth.uid()), 'admin'))
    or shop_id = (select public.current_shop_id())
  )
);

create trigger daily_records_set_updated_at before update on public.daily_records
  for each row execute function public.set_updated_at();

create table public.stock_purchases (
  id uuid primary key default gen_random_uuid(),
  daily_record_id uuid not null references public.daily_records(id) on delete cascade,
  supplier text not null check (char_length(btrim(supplier)) between 1 and 120),
  description text not null check (char_length(btrim(description)) between 1 and 300),
  amount numeric(14,2) not null check (amount > 0),
  paid_from text not null check (paid_from in ('cash', 'float', 'till')),
  created_by uuid,
  created_at timestamptz not null default now()
);
create index stock_purchases_record_idx on public.stock_purchases (daily_record_id);

grant select, insert, update, delete on public.stock_purchases to authenticated;
grant all on public.stock_purchases to service_role;
alter table public.stock_purchases enable row level security;

create policy "Purchases are seen with their record"
on public.stock_purchases for select to authenticated
using (exists (
  select 1 from public.daily_records r
  where r.id = daily_record_id
    and ((select public.has_role((select auth.uid()), 'admin'))
      or r.shop_id = (select public.current_shop_id()))
));
create policy "Purchases are added only while the day is open"
on public.stock_purchases for insert to authenticated
with check (exists (
  select 1 from public.daily_records r
  where r.id = daily_record_id and r.status = 'open'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or r.shop_id = (select public.current_shop_id()))
));
create policy "Purchases are edited only while the day is open"
on public.stock_purchases for update to authenticated
using (exists (
  select 1 from public.daily_records r
  where r.id = daily_record_id and r.status = 'open'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or r.shop_id = (select public.current_shop_id()))
))
with check (exists (
  select 1 from public.daily_records r
  where r.id = daily_record_id and r.status = 'open'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or r.shop_id = (select public.current_shop_id()))
));
create policy "Purchases are removed only while the day is open"
on public.stock_purchases for delete to authenticated
using (exists (
  select 1 from public.daily_records r
  where r.id = daily_record_id and r.status = 'open'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or r.shop_id = (select public.current_shop_id()))
));

create table public.transfers (
  id uuid primary key default gen_random_uuid(),
  daily_record_id uuid not null references public.daily_records(id) on delete cascade,
  from_account text not null check (from_account in ('cash', 'float', 'till')),
  to_account text not null check (to_account in ('cash', 'float', 'till')),
  amount numeric(14,2) not null check (amount > 0),
  created_by uuid,
  created_at timestamptz not null default now(),
  check (from_account <> to_account)
);
create index transfers_record_idx on public.transfers (daily_record_id);

grant select, insert, update, delete on public.transfers to authenticated;
grant all on public.transfers to service_role;
alter table public.transfers enable row level security;

create policy "Transfers are seen with their record"
on public.transfers for select to authenticated
using (exists (
  select 1 from public.daily_records r
  where r.id = daily_record_id
    and ((select public.has_role((select auth.uid()), 'admin'))
      or r.shop_id = (select public.current_shop_id()))
));
create policy "Transfers are added only while the day is open"
on public.transfers for insert to authenticated
with check (exists (
  select 1 from public.daily_records r
  where r.id = daily_record_id and r.status = 'open'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or r.shop_id = (select public.current_shop_id()))
));
create policy "Transfers are edited only while the day is open"
on public.transfers for update to authenticated
using (exists (
  select 1 from public.daily_records r
  where r.id = daily_record_id and r.status = 'open'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or r.shop_id = (select public.current_shop_id()))
))
with check (exists (
  select 1 from public.daily_records r
  where r.id = daily_record_id and r.status = 'open'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or r.shop_id = (select public.current_shop_id()))
));
create policy "Transfers are removed only while the day is open"
on public.transfers for delete to authenticated
using (exists (
  select 1 from public.daily_records r
  where r.id = daily_record_id and r.status = 'open'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or r.shop_id = (select public.current_shop_id()))
));

-- Starts a shop's record for a day. Opening balances come from the last submitted
-- day before it, or from the shop's starting balances on the very first day.
-- Workers can start only today's record (Nairobi time) for their own shop.
create or replace function public.start_daily_record(_shop_id uuid, _date date default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  _today date := (now() at time zone 'Africa/Nairobi')::date;
  _day date := coalesce(_date, _today);
  _is_admin boolean := public.has_role(auth.uid(), 'admin');
  _id uuid;
  _cash numeric;
  _float numeric;
  _till numeric;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  if not _is_admin and (_shop_id is distinct from public.current_shop_id() or _day <> _today) then
    raise exception 'NOT_ALLOWED';
  end if;
  if _day > _today then
    raise exception 'FUTURE_DATE';
  end if;

  select id into _id from public.daily_records where shop_id = _shop_id and record_date = _day;
  if found then
    return _id;
  end if;

  if exists (
    select 1 from public.daily_records
    where shop_id = _shop_id and status = 'open' and record_date < _day
  ) then
    raise exception 'EARLIER_DAY_OPEN';
  end if;

  select closing_cash, closing_float, closing_till into _cash, _float, _till
  from public.daily_records
  where shop_id = _shop_id and record_date < _day and status = 'submitted'
  order by record_date desc limit 1;
  if not found then
    select opening_cash, opening_float, opening_till into _cash, _float, _till
    from public.shops where id = _shop_id;
    if not found then
      raise exception 'Unknown shop';
    end if;
  end if;

  insert into public.daily_records
    (shop_id, record_date, opening_cash, opening_float, opening_till, created_by)
  values (_shop_id, _day, _cash, _float, _till, auth.uid())
  returning id into _id;
  return _id;
end;
$$;
revoke execute on function public.start_daily_record(uuid, date) from public, anon;
grant execute on function public.start_daily_record(uuid, date) to authenticated;

-- Locks a day. The next day's opening balances follow this day's closing balances.
create or replace function public.submit_daily_record(_record_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  _rec public.daily_records;
begin
  select * into _rec from public.daily_records where id = _record_id for update;
  if not found
     or not (public.has_role(auth.uid(), 'admin') or _rec.shop_id = public.current_shop_id()) then
    raise exception 'NOT_ALLOWED';
  end if;
  if _rec.status <> 'open' then
    raise exception 'ALREADY_SUBMITTED';
  end if;
  if _rec.closing_cash is null or _rec.closing_float is null or _rec.closing_till is null then
    raise exception 'CLOSING_MISSING';
  end if;

  update public.daily_records
  set status = 'submitted', submitted_by = auth.uid(), submitted_at = now()
  where id = _record_id;

  update public.daily_records n
  set opening_cash = _rec.closing_cash, opening_float = _rec.closing_float,
      opening_till = _rec.closing_till
  where n.id = (
    select id from public.daily_records
    where shop_id = _rec.shop_id and record_date > _rec.record_date
    order by record_date limit 1
  );

  insert into public.audit_log (actor_id, action, details)
  values (auth.uid(), 'record.submitted', jsonb_build_object(
    'record_id', _rec.id, 'shop_id', _rec.shop_id, 'date', _rec.record_date,
    'closing_cash', _rec.closing_cash, 'closing_float', _rec.closing_float,
    'closing_till', _rec.closing_till
  ));
end;
$$;
revoke execute on function public.submit_daily_record(uuid) from public, anon;
grant execute on function public.submit_daily_record(uuid) to authenticated;

-- Only the owner can open a submitted day again to correct it.
create or replace function public.unlock_daily_record(_record_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  _rec public.daily_records;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'NOT_ALLOWED';
  end if;
  select * into _rec from public.daily_records where id = _record_id for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;
  if _rec.status <> 'submitted' then
    return;
  end if;
  update public.daily_records
  set status = 'open', unlocked_by = auth.uid(), unlocked_at = now()
  where id = _record_id;
  insert into public.audit_log (actor_id, action, details)
  values (auth.uid(), 'record.unlocked', jsonb_build_object(
    'record_id', _rec.id, 'shop_id', _rec.shop_id, 'date', _rec.record_date
  ));
end;
$$;
revoke execute on function public.unlock_daily_record(uuid) from public, anon;
grant execute on function public.unlock_daily_record(uuid) to authenticated;

-- After a day has been unlocked, every change to it is written to the activity log.
create or replace function public.log_record_line_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _rec public.daily_records;
  _before jsonb;
  _after jsonb;
begin
  if tg_op = 'INSERT' then
    _after := to_jsonb(new);
    select * into _rec from public.daily_records where id = new.daily_record_id;
  elsif tg_op = 'UPDATE' then
    _before := to_jsonb(old);
    _after := to_jsonb(new);
    select * into _rec from public.daily_records where id = new.daily_record_id;
  else
    _before := to_jsonb(old);
    select * into _rec from public.daily_records where id = old.daily_record_id;
  end if;
  if _rec.unlocked_at is not null then
    insert into public.audit_log (actor_id, action, details)
    values (auth.uid(), tg_table_name || '.' || lower(tg_op), jsonb_build_object(
      'record_id', _rec.id, 'shop_id', _rec.shop_id, 'date', _rec.record_date,
      'before', _before, 'after', _after
    ));
  end if;
  return null;
end;
$$;
revoke execute on function public.log_record_line_change() from public, anon, authenticated;

create trigger stock_purchases_log_change
after insert or update or delete on public.stock_purchases
for each row execute function public.log_record_line_change();
create trigger transfers_log_change
after insert or update or delete on public.transfers
for each row execute function public.log_record_line_change();

create or replace function public.log_record_closing_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.unlocked_at is not null and new.status = 'open' and (
    new.closing_cash is distinct from old.closing_cash
    or new.closing_float is distinct from old.closing_float
    or new.closing_till is distinct from old.closing_till
  ) then
    insert into public.audit_log (actor_id, action, details)
    values (auth.uid(), 'record.closing_changed', jsonb_build_object(
      'record_id', new.id, 'shop_id', new.shop_id, 'date', new.record_date,
      'before', jsonb_build_object('cash', old.closing_cash, 'float', old.closing_float, 'till', old.closing_till),
      'after', jsonb_build_object('cash', new.closing_cash, 'float', new.closing_float, 'till', new.closing_till)
    ));
  end if;
  return null;
end;
$$;
revoke execute on function public.log_record_closing_change() from public, anon, authenticated;

create trigger daily_records_log_closing_change
after update on public.daily_records
for each row execute function public.log_record_closing_change();

-- ============================================================ starting catalogue
insert into public.catalogue_sections (section) values ('wholesale'), ('school');

select set_config('app.publishing', '1', true);

insert into public.catalogue_items (section, category, name, unit, description, choices, sort_order, status)
select 'school', v.category, v.name, u.unit, v.description, v.choices,
       (row_number() over (order by v.ord, u.ord))::int * 10, 'published'
from (values
  (1, 'Books & paper', 'Exercise book – A5', array['32 pages','48 pages','64 pages','80 pages','96 pages','120 pages','200 pages'], 'The small size', 'Ruled, Squared, Plain'),
  (2, 'Books & paper', 'Exercise book – A4', array['48 pages','64 pages','96 pages','120 pages','200 pages'], 'The big size', 'Ruled, Squared, Plain'),
  (3, 'Books & paper', 'Hardcover book – A4', array['2 quire','3 quire','4 quire'], '', ''),
  (4, 'Books & paper', 'Hardcover book – A5', array['2 quire','3 quire'], '', ''),
  (5, 'Books & paper', 'Graph book', array[''], '', ''),
  (6, 'Books & paper', 'Drawing book', array[''], '', ''),
  (7, 'Books & paper', 'Foolscap paper', array['Quarter ream','Half ream','Full ream'], '', ''),
  (8, 'Books & paper', 'Book covers', array['Brown paper','Clear plastic'], '', ''),
  (9, 'Stationery', 'Scientific calculator', array[''], '', ''),
  (10, 'Stationery', 'Mathematical set', array[''], '', ''),
  (11, 'Stationery', 'Biro pens', array['Single','Packet'], '', 'Blue, Black, Red'),
  (12, 'Stationery', 'HB pencils', array['Single','Packet'], '', ''),
  (13, 'Stationery', 'Rubber (eraser)', array[''], '', ''),
  (14, 'Stationery', 'Sharpener', array[''], '', ''),
  (15, 'Stationery', 'Ruler', array['15 cm','30 cm'], '', ''),
  (16, 'Stationery', 'Crayons', array[''], '', ''),
  (17, 'Stationery', 'Colour pencils', array[''], '', ''),
  (18, 'Stationery', 'Office glue', array[''], '', ''),
  (19, 'Stationery', 'Pencil case', array[''], '', ''),
  (20, 'Stationery', 'School bag', array['Small','Medium','Large'], '', ''),
  (21, 'Shoes & socks', 'School shoes', array['Kids 9 – 13','Size 1 – 3','Size 4 – 6','Size 7 – 10'], 'Tell us the exact size on WhatsApp', 'Black, Brown'),
  (22, 'Shoes & socks', 'Rubber shoes (games)', array['Kids 9 – 13','Size 1 – 3','Size 4 – 6','Size 7 – 10'], 'Tell us the exact size on WhatsApp', 'Black, White'),
  (23, 'Shoes & socks', 'School socks', array['1 pair','3 pairs'], '', 'Grey, White, Black, Navy blue, Maroon, Green'),
  (24, 'Shoes & socks', 'Slippers', array['Small','Medium','Large'], '', 'Blue, Black, Red, Green'),
  (25, 'Shoes & socks', 'Crocs', array['Small','Medium','Large'], '', 'Black, Navy blue, White, Pink'),
  (26, 'Shoes & socks', 'Shoe polish', array[''], '', 'Black, Brown'),
  (27, 'Shoes & socks', 'Shoe brush', array[''], '', ''),
  (28, 'Boarding items', 'Bucket', array['10 litres','20 litres'], '', ''),
  (29, 'Boarding items', 'Basin', array['Small','Medium','Large'], '', ''),
  (30, 'Boarding items', 'Metal box (trunk)', array['Small','Medium','Large'], '', ''),
  (31, 'Boarding items', 'Padlock', array['Small','Medium','Large'], '', ''),
  (32, 'Boarding items', 'Blanket', array[''], '', ''),
  (33, 'Boarding items', 'Bedsheets (pair)', array[''], '', ''),
  (34, 'Boarding items', 'Towel', array[''], '', ''),
  (35, 'Boarding items', 'Hangers', array[''], '', ''),
  (36, 'Boarding items', 'Pegs', array[''], '', ''),
  (37, 'Boarding items', 'Plate, cup & spoon', array[''], '', ''),
  (38, 'Boarding items', 'Water bottle', array[''], '', ''),
  (39, 'Boarding items', 'Torch', array[''], '', ''),
  (40, 'Personal care', 'Bar soap', array[''], '', ''),
  (41, 'Personal care', 'Bathing soap', array[''], '', ''),
  (42, 'Personal care', 'Washing powder', array['Small','Medium','Large'], '', ''),
  (43, 'Personal care', 'Toothpaste', array[''], '', ''),
  (44, 'Personal care', 'Toothbrush', array[''], '', ''),
  (45, 'Personal care', 'Tissue paper', array['Single roll','Pack of 4','Pack of 10'], '', ''),
  (46, 'Personal care', 'Petroleum jelly', array['Small','Medium','Large'], '', ''),
  (47, 'Personal care', 'Body lotion', array[''], '', ''),
  (48, 'Personal care', 'Sanitary pads', array[''], '', ''),
  (49, 'Personal care', 'Comb', array[''], '', ''),
  (50, 'Snacks & drinks', 'Juice (to dilute)', array['1.5 litres','3 litres','5 litres'], '', ''),
  (51, 'Snacks & drinks', 'Biscuits', array['Single packet','Carton'], '', ''),
  (52, 'Snacks & drinks', 'Sugar', array['1 kg','2 kg'], '', ''),
  (53, 'Snacks & drinks', 'Drinking chocolate', array[''], '', ''),
  (54, 'Snacks & drinks', 'Margarine', array['250 g','500 g','1 kg'], '', ''),
  (55, 'Snacks & drinks', 'Peanut butter', array[''], '', ''),
  (56, 'Snacks & drinks', 'Tomato sauce', array[''], '', '')
) as v(ord, category, name, units, description, choices)
cross join lateral unnest(v.units) with ordinality as u(unit, ord);

select set_config('app.publishing', '', true);

update public.catalogue_sections
set published_items = public.catalogue_snapshot('school'), published_at = now()
where section = 'school';