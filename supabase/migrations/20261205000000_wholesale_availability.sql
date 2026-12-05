-- The wholesale list on the website also needs to know which products are NOT
-- available, so the site can say "sorry, not available for now" and suggest
-- another brand of the same type. The school list is unchanged: available items only.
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
        'available', available
      )
      order by sort_order, created_at, name, unit
    ),
    '[]'::jsonb
  )
  from public.catalogue_items
  where section = _section and (available or _section = 'wholesale')
$$;
revoke execute on function public.catalogue_snapshot(text) from public, anon, authenticated;
