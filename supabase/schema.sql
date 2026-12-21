-- ============================================================================
-- MININDU VITHANAGE PORTFOLIO : SUPABASE CMS SCHEMA
-- Run this in your Supabase SQL Editor when switching from mock mode to live.
-- ============================================================================

-- 1. Site Settings (single row id = 'main')
create table if not exists public.site_settings (
  id text primary key default 'main',
  brand_wordmark text not null default 'MININDU.STUDIO',
  name text not null,
  monogram text not null default 'MV',
  role text not null,
  tagline text not null,
  location text not null,
  email text not null,
  phone text not null,
  studio_name text not null,
  personal_photo_name text not null,
  bio text not null,
  extended_bio text not null,
  author_image text default '',
  socials jsonb not null default '[]'::jsonb,
  clients jsonb not null default '[]'::jsonb,
  gear jsonb not null default '[]'::jsonb,
  division_covers jsonb not null default '{}'::jsonb,
  contact_sheet_ids jsonb not null default '{}'::jsonb,
  design_settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Photography Albums
create table if not exists public.photo_albums (
  id uuid primary key default gen_random_uuid(),
  division text not null check (division in ('southframe', 'minindu')),
  name text not null,
  description text default '',
  year text default '2026',
  cover_photo_id uuid,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Photography Items
create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references public.photo_albums(id) on delete set null,
  division text not null check (division in ('southframe', 'minindu')),
  frame_number text not null,
  title text not null,
  category text not null,
  client_or_series text not null,
  src text not null,
  thumb_src text,
  alt text not null,
  aspect text not null default 'portrait',
  description text default '',
  exif jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. Design Moodboard Items (Manipulations, Flyers, Logos)
create table if not exists public.design_moodboards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  category_label text not null,
  sub_category text default '',
  tools text not null default 'Photoshop',
  year text not null default '2026',
  src text not null,
  thumb_src text,
  alt text not null,
  aspect text not null default 'landscape',
  notes text default '',
  swatches jsonb not null default '["#0A0A0A","#D12424","#EFEEEB"]'::jsonb,
  case_study_slug text,
  created_at timestamptz not null default now()
);

-- 5. Design Case Studies
create table if not exists public.design_projects (
  slug text primary key,
  index text not null,
  title text not null,
  subtitle text not null,
  category text not null,
  year text not null,
  client text not null,
  role text not null,
  deliverables jsonb not null default '[]'::jsonb,
  cover_image text not null,
  summary text not null,
  challenge text not null,
  approach text not null,
  outcome text not null,
  metrics jsonb not null default '[]'::jsonb,
  plates jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security (Public READ, Authenticated Author WRITE)
alter table public.site_settings enable row level security;
alter table public.photo_albums enable row level security;
alter table public.photos enable row level security;
alter table public.design_moodboards enable row level security;
alter table public.design_projects enable row level security;

create policy "Public read site_settings" on public.site_settings for select using (true);
create policy "Auth write site_settings" on public.site_settings for all using (auth.role() = 'authenticated');

create policy "Public read photo_albums" on public.photo_albums for select using (true);
create policy "Auth write photo_albums" on public.photo_albums for all using (auth.role() = 'authenticated');

create policy "Public read photos" on public.photos for select using (true);
create policy "Auth write photos" on public.photos for all using (auth.role() = 'authenticated');

create policy "Public read design_moodboards" on public.design_moodboards for select using (true);
create policy "Auth write design_moodboards" on public.design_moodboards for all using (auth.role() = 'authenticated');

create policy "Public read design_projects" on public.design_projects for select using (true);
create policy "Auth write design_projects" on public.design_projects for all using (auth.role() = 'authenticated');

-- Public Storage Bucket for Uploaded Media
insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do nothing;

create policy "Public read portfolio-media" on storage.objects
  for select using (bucket_id = 'portfolio-media');

create policy "Auth upload portfolio-media" on storage.objects
  for insert with check (bucket_id = 'portfolio-media' and auth.role() = 'authenticated');

create policy "Auth delete portfolio-media" on storage.objects
  for delete using (bucket_id = 'portfolio-media' and auth.role() = 'authenticated');
