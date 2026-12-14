-- Business Vault: monthly statements (M-Pesa or till) that workers upload as PDF. Optional for workers.
create table if not exists public.shop_statements (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  month date not null check (month = date_trunc('month', month)::date),
  kind text not null check (kind in ('mpesa', 'till')),
  file_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 200),
  size_bytes integer not null check (size_bytes > 0),
  uploaded_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists shop_statements_shop_month_idx on public.shop_statements (shop_id, month desc);

alter table public.shop_statements enable row level security;
grant select, insert, delete on public.shop_statements to authenticated;
grant all on public.shop_statements to service_role;

drop policy if exists "Statements: owner sees all, workers see their shop" on public.shop_statements;
create policy "Statements: owner sees all, workers see their shop"
  on public.shop_statements for select to authenticated
  using (public.has_role(auth.uid(), 'admin') or shop_id = public.current_shop_id());

drop policy if exists "Statements: workers add for their shop" on public.shop_statements;
create policy "Statements: workers add for their shop"
  on public.shop_statements for insert to authenticated
  with check (
    uploaded_by = auth.uid()
    and shop_id = public.current_shop_id()
    and file_path like shop_id::text || '/%'
  );

drop policy if exists "Statements: only the owner removes" on public.shop_statements;
create policy "Statements: only the owner removes"
  on public.shop_statements for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- Private bucket. Files are opened with short-lived links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('business-files', 'business-files', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

drop policy if exists "Business files: add to own shop folder" on storage.objects;
create policy "Business files: add to own shop folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'business-files'
    and (storage.foldername(name))[1] = public.current_shop_id()::text
  );

drop policy if exists "Business files: read" on storage.objects;
create policy "Business files: read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'business-files'
    and (
      public.has_role(auth.uid(), 'admin')
      or (storage.foldername(name))[1] = public.current_shop_id()::text
    )
  );

drop policy if exists "Business files: owner removes" on storage.objects;
create policy "Business files: owner removes"
  on storage.objects for delete to authenticated
  using (bucket_id = 'business-files' and public.has_role(auth.uid(), 'admin'));
