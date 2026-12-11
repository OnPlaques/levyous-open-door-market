-- Two more catalogue sections: farm supplies and spare parts, with prices set by the owner.
alter table public.catalogue_sections drop constraint if exists catalogue_sections_section_check;
alter table public.catalogue_sections
  add constraint catalogue_sections_section_check
  check (section in ('wholesale', 'school', 'household', 'agri', 'spares'));

insert into public.catalogue_sections (section) values ('agri'), ('spares') on conflict (section) do nothing;
