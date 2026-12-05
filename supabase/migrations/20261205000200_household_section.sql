-- A third catalogue section: utensils and household items, with prices set by the owner.
alter table public.catalogue_sections drop constraint if exists catalogue_sections_section_check;
alter table public.catalogue_sections
  add constraint catalogue_sections_section_check
  check (section in ('wholesale', 'school', 'household'));

insert into public.catalogue_sections (section) values ('household') on conflict (section) do nothing;
