-- Optional product photo for catalogue items (shown as a small square picture on the website).
alter table public.catalogue_items add column if not exists image_url text not null default '';

-- Public bucket: the website shows these pictures to everyone. Only the owner can add or remove.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-photos', 'product-photos', true, 2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "Product photos: owner can add" on storage.objects;
create policy "Product photos: owner can add"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'product-photos' and public.has_role(auth.uid(), 'admin'));

drop policy if exists "Product photos: owner can remove" on storage.objects;
create policy "Product photos: owner can remove"
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-photos' and public.has_role(auth.uid(), 'admin'));

-- The published list now carries each item's photo.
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
        'price', price, 'description', description, 'choices', choices,
        'image', image_url
      )
      order by sort_order, created_at, name, unit
    ),
    '[]'::jsonb
  )
  from public.catalogue_items
  where section = _section and available
$$;
revoke execute on function public.catalogue_snapshot(text) from public, anon, authenticated;
