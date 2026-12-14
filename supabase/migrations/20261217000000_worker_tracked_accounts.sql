-- Which balances a worker records each day. Some workers have no M-Pesa float, for example.
alter table public.profiles
  add column if not exists tracks text[] not null default array['cash', 'float', 'till'];

alter table public.profiles drop constraint if exists profiles_tracks_valid;
alter table public.profiles add constraint profiles_tracks_valid
  check (tracks <@ array['cash', 'float', 'till'] and cardinality(tracks) >= 1);
