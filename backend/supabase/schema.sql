-- SmartFert Supabase schema
-- Run in Supabase SQL editor

create extension if not exists "pgcrypto";

create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  device_id text unique not null,
  name text,
  status text default 'Offline',
  last_seen timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.sensor_readings (
  id uuid primary key default gen_random_uuid(),
  device_id text not null references public.devices(device_id) on delete cascade,
  temperature double precision not null,
  humidity double precision not null,
  soil_moisture double precision not null,
  soil_moisture_level text,
  ph double precision,
  created_at timestamptz not null default now()
);

create index if not exists sensor_readings_device_created_idx
  on public.sensor_readings (device_id, created_at desc);

create table if not exists public.prediction_runs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  crop_type text not null,
  soil_type text not null,
  soil_ph double precision,
  rainfall double precision,
  temperature double precision,
  humidity double precision,
  wind_speed double precision,
  soil_moisture_level text,
  growth_stage text,
  irrigation_type text,
  fertilizer_type text,
  predicted_n double precision,
  predicted_p double precision,
  predicted_k double precision,
  application_rate double precision,
  land_size double precision,
  land_unit text,
  land_area_ha double precision,
  total_fertilizer_kg double precision,
  total_fertilizer_g double precision
);

create table if not exists public.dispenser_operations (
  id uuid primary key default gen_random_uuid(),
  prediction_id uuid references public.prediction_runs(id),
  fertilizer_type text,
  target_application_rate double precision,
  actual_dispensed_amount double precision,
  status text not null default 'PENDING',
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- ESP32 / backend typically use service role; tighten RLS for production as needed.
alter table public.devices enable row level security;
alter table public.sensor_readings enable row level security;
alter table public.prediction_runs enable row level security;
alter table public.dispenser_operations enable row level security;
