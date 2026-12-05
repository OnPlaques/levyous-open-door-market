-- Optional receipt for a stock purchase: a private file in storage plus its path on the purchase.
alter table public.stock_purchases add column if not exists receipt_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts', 'receipts', false, 8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf']
)
on conflict (id) do nothing;

-- Files live in a folder named after the shop id: <shop id>/<day>/<file>.
-- A worker can add and see receipts for their own shop only. The owner can see all and remove.
create policy "Receipts: add for own shop or owner"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and ((storage.foldername(name))[1] = public.current_shop_id()::text
         or public.has_role(auth.uid(), 'admin'))
  );

create policy "Receipts: see own shop or owner"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'receipts'
    and ((storage.foldername(name))[1] = public.current_shop_id()::text
         or public.has_role(auth.uid(), 'admin'))
  );

create policy "Receipts: owner can remove"
  on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and public.has_role(auth.uid(), 'admin'));
