-- ============================================================================
-- CACTUS VISION — Supabase PostgreSQL Schema & Row-Level Security Policies
-- Run in your Supabase SQL Editor before deploying /api/apply
-- ============================================================================

create extension if not exists pgcrypto;

create table if not exists public.contributor_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null check (char_length(trim(email)) between 5 and 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  organisation text not null check (char_length(trim(organisation)) between 2 and 160),
  github_profile text check (github_profile is null or char_length(trim(github_profile)) <= 200),
  area_of_interest text not null check (
    area_of_interest in (
      'Embedded Systems',
      'ESP32 Development',
      'Computer Vision',
      'Machine Learning',
      'Firmware Engineering',
      'Hardware Design',
      'UI/UX Design',
      'Technical Documentation'
    )
  ),
  previous_experience text not null check (char_length(trim(previous_experience)) between 10 and 2000),
  introduction text not null check (char_length(trim(introduction)) between 10 and 2000),
  status text not null default 'received' check (status in ('received', 'reviewing', 'accepted', 'archived')),
  source_ip_hash text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_contributor_applications_created_at
  on public.contributor_applications (created_at desc);

create index if not exists idx_contributor_applications_area
  on public.contributor_applications (area_of_interest);

-- Enable Row Level Security (mandatory to protect applicant PII)
alter table public.contributor_applications enable row level security;

-- Revoke broad default privileges
revoke all on table public.contributor_applications from anon, authenticated;

-- Allow public/anon insert ONLY when status is default 'received'
-- (Service role key used by Next.js /api/apply bypasses RLS safely on server,
--  while anon-only setups can still submit without exposing SELECT/UPDATE/DELETE.)
grant insert (
  full_name,
  email,
  organisation,
  github_profile,
  area_of_interest,
  previous_experience,
  introduction
) on table public.contributor_applications to anon;

drop policy if exists "allow_public_application_insert" on public.contributor_applications;
create policy "allow_public_application_insert"
  on public.contributor_applications
  for insert
  to anon
  with check (status = 'received');

-- Explicitly deny public reads/updates/deletes (only service_role / dashboard admins can read)
drop policy if exists "deny_public_select" on public.contributor_applications;
create policy "deny_public_select"
  on public.contributor_applications
  for select
  to anon, authenticated
  using (false);
