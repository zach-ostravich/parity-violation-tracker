-- =========================================================
-- Rate Parity Violation Tracker — Supabase schema
-- Run this once in the Supabase SQL Editor (Project > SQL Editor > New query)
-- =========================================================

-- Needed for gen_random_uuid()
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------
-- Status enum
-- ---------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'violation_status') then
    create type violation_status as enum ('new', 'in_review', 'disputed', 'resolved');
  end if;
end $$;

-- ---------------------------------------------------------
-- Hotels
-- ---------------------------------------------------------
create table if not exists hotels (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text,
  state text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- Violations
-- ---------------------------------------------------------
create table if not exists violations (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid references hotels(id) on delete set null,

  -- where the violation was found
  ota text not null,                -- e.g. Expedia, Booking.com, Hotels.com, Google Hotel Ads
  channel_type text default 'OTA',  -- OTA, Wholesaler, Metasearch, Opaque, Other

  -- rate details
  room_type text,
  stay_date date,                   -- the date being shopped/compared
  found_date date not null default current_date,  -- when the RM spotted it
  our_rate numeric(10,2),
  ota_rate numeric(10,2),
  currency text not null default 'USD',

  -- evidence
  screenshot_url text,              -- legacy single-screenshot field, superseded by violation_screenshots below
  booking_url text,
  notes text,

  -- tracking / ownership
  reported_by text,                 -- free-text name (no login required)
  assigned_to text,
  status violation_status not null default 'new',
  resolution_notes text,
  resolved_date date,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_violations_hotel on violations(hotel_id);
create index if not exists idx_violations_status on violations(status);
create index if not exists idx_violations_ota on violations(ota);
create index if not exists idx_violations_found_date on violations(found_date);

-- ---------------------------------------------------------
-- Violation screenshots (one violation can have many)
-- ---------------------------------------------------------
create table if not exists violation_screenshots (
  id uuid primary key default gen_random_uuid(),
  violation_id uuid not null references violations(id) on delete cascade,
  url text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_violation_screenshots_violation on violation_screenshots(violation_id);

-- keep updated_at fresh
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_violations_updated_at on violations;
create trigger trg_violations_updated_at
  before update on violations
  for each row execute function set_updated_at();

-- ---------------------------------------------------------
-- Row Level Security
-- This dashboard is an internal, link-based tool with NO login,
-- so we open read/write to the anon role (the public API key).
-- Do not put anything more sensitive than parity data in this schema.
-- ---------------------------------------------------------
alter table hotels enable row level security;
alter table violations enable row level security;
alter table violation_screenshots enable row level security;

drop policy if exists "hotels_public_all" on hotels;
create policy "hotels_public_all" on hotels
  for all using (true) with check (true);

drop policy if exists "violations_public_all" on violations;
create policy "violations_public_all" on violations
  for all using (true) with check (true);

drop policy if exists "violation_screenshots_public_all" on violation_screenshots;
create policy "violation_screenshots_public_all" on violation_screenshots
  for all using (true) with check (true);

-- ---------------------------------------------------------
-- Seed hotels (Aparium portfolio — edit/add as needed)
-- ---------------------------------------------------------
insert into hotels (name, city, state) values
  ('Crossroads Hotel', 'Kansas City', 'MO'),
  ('Detroit Foundation Hotel', 'Detroit', 'MI'),
  ('Hewing Hotel', 'Minneapolis', 'MN'),
  ('Hotel Haya', 'Tampa', 'FL'),
  ('Populus Denver', 'Denver', 'CO'),
  ('Populus Seattle', 'Seattle', 'WA'),
  ('Hotel Heron', 'Alexandria', 'VA'),
  ('Jasper Hotel', 'Fargo', 'ND'),
  ('Surety Hotel', 'Des Moines', 'IA'),
  ('Hotel Granada', 'Atlanta', 'GA'),
  ('Clayton Members Club & Hotel', 'Denver', 'CO')
on conflict do nothing;

-- ---------------------------------------------------------
-- Storage bucket for violation screenshots
-- (Buckets can't be created via SQL — see README step 4.
--  This policy just prepares storage RLS once the bucket exists.)
-- ---------------------------------------------------------
-- After creating a PUBLIC bucket named "violation-screenshots" in
-- Storage > Buckets, run this so uploads work without login. Downloads
-- don't need a policy at all since the bucket itself is public — this
-- intentionally grants INSERT only, not SELECT, so the bucket contents
-- can't be listed/enumerated via the API (Supabase Advisor will flag a
-- broader "for all" policy here as over-permissive):
--
-- create policy "screenshots_insert_only"
-- on storage.objects for insert
-- with check (bucket_id = 'violation-screenshots');
