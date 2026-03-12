-- ============================================================
-- Moodle Layer — Database Schema
-- Run this in the Supabase SQL Editor only for a fresh database.
-- If your database already exists, do not rerun this whole file.
-- For the annotation feature, run docs/annotation-migration.sql instead.
-- ============================================================

-- 1. Profiles
-- Linked 1:1 to auth.users via id.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  preferred_language text not null default 'en',
  created_at timestamptz not null default now()
);

-- 2. Courses
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  join_code varchar(6) not null unique,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index idx_courses_join_code on public.courses(join_code);

-- 3. Enrollments (many-to-many: profiles <-> courses)
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique(user_id, course_id)
);

create index idx_enrollments_user on public.enrollments(user_id);
create index idx_enrollments_course on public.enrollments(course_id);

-- 4. Documents
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  pdf_url text not null,
  added_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index idx_documents_course on public.documents(course_id);

-- 5. Explanations
create table public.explanations (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  page_number int not null,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  audio_url text,
  annotation_x double precision,
  annotation_y double precision,
  annotation_width double precision,
  annotation_height double precision,
  annotation_color text,
  language text not null default 'en',
  type text not null check (type in ('text', 'audio')),
  created_at timestamptz not null default now()
);

create index idx_explanations_doc_page on public.explanations(document_id, page_number);

-- Existing database migration:
-- run docs/annotation-migration.sql instead of rerunning this full schema.
alter table public.explanations add column if not exists annotation_x double precision;
alter table public.explanations add column if not exists annotation_y double precision;
alter table public.explanations add column if not exists annotation_width double precision;
alter table public.explanations add column if not exists annotation_height double precision;
alter table public.explanations add column if not exists annotation_color text;

-- 6. Translations (cached translation results)
create table public.translations (
  id uuid primary key default gen_random_uuid(),
  explanation_id uuid not null references public.explanations(id) on delete cascade,
  target_language text not null,
  translated_text text not null,
  tts_audio_url text,
  created_at timestamptz not null default now(),
  unique(explanation_id, target_language)
);

create index idx_translations_explanation on public.translations(explanation_id);

-- ============================================================
-- Row-Level Security (RLS) Policies
-- ============================================================

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.documents enable row level security;
alter table public.explanations enable row level security;
alter table public.translations enable row level security;

-- Helper: check if the current user is enrolled in a given course
create or replace function public.is_enrolled(p_course_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.enrollments
    where user_id = auth.uid() and course_id = p_course_id
  );
$$;

-- ----- profiles -----
create policy "Users can read own profile"
  on public.profiles for select
  using (id = auth.uid());

create policy "Users can update own profile"
  on public.profiles for update
  using (id = auth.uid());

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (id = auth.uid());

-- ----- courses -----
create policy "Enrolled users can read courses"
  on public.courses for select
  using (public.is_enrolled(id));

create policy "Authenticated users can create courses"
  on public.courses for insert
  with check (auth.uid() is not null);

-- ----- enrollments -----
create policy "Users can read own enrollments"
  on public.enrollments for select
  using (user_id = auth.uid());

create policy "Users can insert own enrollments"
  on public.enrollments for insert
  with check (user_id = auth.uid());

-- ----- documents -----
create policy "Enrolled members can read documents"
  on public.documents for select
  using (public.is_enrolled(course_id));

create policy "Enrolled members can insert documents"
  on public.documents for insert
  with check (public.is_enrolled(course_id));

-- ----- explanations -----
create policy "Enrolled members can read explanations"
  on public.explanations for select
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_id
        and public.is_enrolled(d.course_id)
    )
  );

create policy "Enrolled members can insert explanations"
  on public.explanations for insert
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.documents d
      where d.id = document_id
        and public.is_enrolled(d.course_id)
    )
  );

-- ----- translations -----
create policy "Enrolled members can read translations"
  on public.translations for select
  using (
    exists (
      select 1 from public.explanations e
      join public.documents d on d.id = e.document_id
      where e.id = explanation_id
        and public.is_enrolled(d.course_id)
    )
  );

create policy "Authenticated users can insert translations"
  on public.translations for insert
  with check (auth.uid() is not null);

-- ============================================================
-- RPC: Join a course by join code
-- Uses SECURITY DEFINER so the function can read the courses
-- table (which the user may not have access to yet) and insert
-- an enrollment row.
-- ============================================================
create or replace function public.join_course_by_code(p_join_code varchar)
returns uuid
language plpgsql
security definer
as $$
declare
  v_course_id uuid;
begin
  -- Look up the course
  select id into v_course_id
  from public.courses
  where join_code = p_join_code;

  if v_course_id is null then
    raise exception 'Invalid join code';
  end if;

  -- Insert enrollment (unique constraint prevents duplicates)
  insert into public.enrollments (user_id, course_id)
  values (auth.uid(), v_course_id)
  on conflict (user_id, course_id) do nothing;

  return v_course_id;
end;
$$;

-- ============================================================
-- Supabase Storage — Audio Bucket
-- ============================================================

-- Create the audio bucket (public = false means RLS applies).
insert into storage.buckets (id, name, public)
values ('audio', 'audio', false);

-- Authenticated users can upload audio files.
create policy "Authenticated users can upload audio"
  on storage.objects for insert
  with check (
    bucket_id = 'audio'
    and auth.uid() is not null
  );

-- Authenticated users can read audio files in the audio bucket.
-- (Fine-grained per-course check would require parsing the path;
--  keeping it simple since explanation-level RLS already gates access.)
create policy "Authenticated users can read audio"
  on storage.objects for select
  using (
    bucket_id = 'audio'
    and auth.uid() is not null
  );
