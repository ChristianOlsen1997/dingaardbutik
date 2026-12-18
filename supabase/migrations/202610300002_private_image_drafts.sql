begin;
create table private.farm_image_drafts (
  farm_id text not null references public.farms(id),
  source_sha256 text not null check (source_sha256 ~ '^[0-9a-f]{64}$'),
  source_filename text not null,
  bucket_id text not null default 'farm-originals',
  gallery_path text not null,
  thumbnail_path text not null,
  gallery_bytes integer not null check (gallery_bytes > 0),
  thumbnail_bytes integer not null check (thumbnail_bytes > 0),
  sort_order integer not null check (sort_order >= 0),
  alt_text text not null,
  permission_status text not null default 'pending' check (permission_status in ('pending','approved','rejected')),
  usage_scope text not null default 'app-only' check (usage_scope = 'app-only'),
  credit text,
  uploaded_at timestamptz not null default now(),
  primary key (farm_id, source_sha256)
);
alter table private.farm_image_drafts enable row level security;
revoke all on private.farm_image_drafts from public, anon, authenticated;
commit;
