-- Keep live site_settings schemas aligned with fields used by the admin CMS.
-- Safe to run more than once.
alter table public.site_settings
  add column if not exists division_covers jsonb not null default '{}'::jsonb,
  add column if not exists contact_sheet_ids jsonb not null default '{}'::jsonb,
  add column if not exists design_settings jsonb not null default '{}'::jsonb;

-- Refresh the PostgREST schema cache so the new columns are immediately visible.
notify pgrst, 'reload schema';
