-- Discovery only. No accounts, favorites or commerce.
begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.regions (
  id text primary key, name text not null, introduction text not null
);
create table public.farms (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind text not null check (kind in ('farm', 'webshop')),
  name text not null check (length(btrim(name)) > 0),
  description text not null,
  region_id text references public.regions(id),
  address text,
  postal_code text check (postal_code ~ '^[0-9]{4}$'),
  city text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  phone text,
  website_url text check (website_url ~ '^https?://'),
  facebook_url text check (facebook_url ~ '^https?://([a-z0-9-]+\.)*(facebook\.com|fb\.com|fb\.me)(/|$)'),
  source_url text,
  legacy_map_position jsonb,
  opening_hours_note text,
  timezone text not null default 'Europe/Copenhagen' check (timezone = 'Europe/Copenhagen'),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  check ((latitude is null) = (longitude is null)),
  check (kind = 'webshop' or (region_id is not null and address is not null
    and postal_code is not null and city is not null and latitude is not null))
);
create index farms_region_idx on public.farms(region_id) where published;
create table public.categories (
  id text primary key, name text not null unique
);
create table public.farm_categories (
  farm_id text not null references public.farms(id) on delete cascade,
  category_id text not null references public.categories(id),
  primary key (farm_id, category_id)
);

-- Multiple ordered windows per day. Split overnight windows at midnight.
create function private.valid_opening_periods(periods jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare p jsonb; last_close text := '00:00';
begin
  if jsonb_typeof(periods) is distinct from 'array' then return false; end if;
  for p in select value from jsonb_array_elements(periods) loop
    if jsonb_typeof(p) is distinct from 'object'
      or jsonb_typeof(p->'opens') is distinct from 'string'
      or jsonb_typeof(p->'closes') is distinct from 'string' then return false; end if;
    if not ((p->>'opens') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
      or not ((p->>'closes') ~ '^(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)$')
      or (p->>'opens') >= (p->>'closes')
      or (p->>'opens') < last_close then return false; end if;
    last_close := p->>'closes';
  end loop;
  return true;
end $$;
revoke all on function private.valid_opening_periods(jsonb) from public;
create table public.farm_opening_hours (
  farm_id text not null references public.farms(id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),
  status text not null check (status in ('open', 'closed', 'appointment', 'all_day')),
  periods jsonb not null default '[]'::jsonb check (private.valid_opening_periods(periods)),
  primary key (farm_id, weekday),
  check ((status = 'open' and jsonb_array_length(periods) > 0)
    or (status <> 'open' and periods = '[]'::jsonb))
);
create table public.farm_images (
  id uuid primary key default gen_random_uuid(),
  farm_id text not null references public.farms(id) on delete cascade,
  url text not null check (url ~ '^https://'),
  alt_text text not null,
  caption text,
  sort_order integer not null default 0 check (sort_order >= 0)
);
create index farm_images_order_idx on public.farm_images(farm_id, sort_order, id);
-- Exact original records and geocoding provenance are not exposed to the API.
create table private.farm_import_sources (
  farm_id text primary key references public.farms(id),
  original jsonb not null,
  geocoding jsonb,
  imported_at timestamptz not null default now()
);
revoke all on all tables in schema private from public, anon, authenticated;

alter table public.regions enable row level security;
alter table public.farms enable row level security;
alter table public.categories enable row level security;
alter table public.farm_categories enable row level security;
alter table public.farm_opening_hours enable row level security;
alter table public.farm_images enable row level security;
revoke all on public.regions, public.farms, public.categories, public.farm_categories,
  public.farm_opening_hours, public.farm_images from public, anon, authenticated;
grant select on public.regions, public.farms, public.categories, public.farm_categories,
  public.farm_opening_hours, public.farm_images to anon, authenticated;
create policy public_regions on public.regions for select to anon, authenticated using (true);
create policy published_farms on public.farms for select to anon, authenticated using (published);
create policy public_categories on public.categories for select to anon, authenticated using (true);
create policy published_farm_categories on public.farm_categories for select to anon, authenticated
  using (exists (select 1 from public.farms f where f.id = farm_id and f.published));
create policy published_farm_hours on public.farm_opening_hours for select to anon, authenticated
  using (exists (select 1 from public.farms f where f.id = farm_id and f.published));
create policy published_farm_images on public.farm_images for select to anon, authenticated
  using (exists (select 1 from public.farms f where f.id = farm_id and f.published));
commit;
