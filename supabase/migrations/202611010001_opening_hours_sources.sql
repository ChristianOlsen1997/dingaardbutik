begin;
alter table public.farms
  add column if not exists opening_hours_source_name text,
  add column if not exists opening_hours_source_url text,
  add column if not exists opening_hours_checked_at date;
comment on column public.farms.opening_hours_source_name is 'Actual verified source; Google only for hours read on Google.';
comment on column public.farms.opening_hours_checked_at is 'Date the opening hours were checked against the source, not its publication date.';
commit;
