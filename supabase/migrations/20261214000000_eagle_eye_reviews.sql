-- Eagle's Eye: the owner's answer to each flag ("this is normal" or "looks wrong").
-- The flags themselves are worked out from the daily records each time, so only the answers are kept.
create table public.eagle_eye_reviews (
  flag_key text primary key check (char_length(flag_key) between 1 and 200),
  verdict text not null check (verdict in ('normal', 'wrong')),
  reviewed_by uuid,
  reviewed_at timestamptz not null default now()
);

grant select, insert, update, delete on public.eagle_eye_reviews to authenticated;
grant all on public.eagle_eye_reviews to service_role;
alter table public.eagle_eye_reviews enable row level security;

create policy "Owner manages Eagle's Eye answers"
  on public.eagle_eye_reviews for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));
