-- Moodle Layer — Annotation migration
-- Run this on an existing database that already has the base schema.

alter table public.explanations add column if not exists annotation_x double precision;
alter table public.explanations add column if not exists annotation_y double precision;
alter table public.explanations add column if not exists annotation_width double precision;
alter table public.explanations add column if not exists annotation_height double precision;
alter table public.explanations add column if not exists annotation_color text;