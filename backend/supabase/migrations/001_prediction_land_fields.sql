-- Migration: add land-size / total-fertilizer fields to prediction history.
-- Safe to run on existing SmartFert Supabase projects.

alter table public.prediction_runs add column if not exists land_size double precision;
alter table public.prediction_runs add column if not exists land_unit text;
alter table public.prediction_runs add column if not exists land_area_ha double precision;
alter table public.prediction_runs add column if not exists total_fertilizer_kg double precision;
alter table public.prediction_runs add column if not exists total_fertilizer_g double precision;
