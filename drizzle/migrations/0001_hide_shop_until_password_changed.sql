create or replace function public.current_shop_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select shop_id from public.profiles
  where id = auth.uid() and active and not must_change_password
$$;