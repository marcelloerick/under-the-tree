-- Pohon Natal - Supabase Schema
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto;

-- Tabel publik ornamen (tanpa data rahasia)
create table if not exists public.ornaments (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 1 and 140),
  ornament_type text not null check (
    ornament_type in (
      'bauble',
      'star',
      'candy',
      'bell',
      'gift',
      'snowman',
      'carrot',
      'reindeer',
      'penguin',
      'corgi',
      'paper'
    )
  ),
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  x double precision not null,
  y double precision not null,
  z double precision not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tabel privat rahasia (hash token edit & hash IP untuk rate limit)
create table if not exists public.ornament_secrets (
  ornament_id uuid primary key references public.ornaments(id) on delete cascade,
  edit_token_hash text not null,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists ornament_secrets_ip_created_idx
  on public.ornament_secrets (ip_hash, created_at desc);

-- Row Level Security (RLS)
alter table public.ornaments enable row level security;
alter table public.ornament_secrets enable row level security;

-- Semua orang boleh membaca daftar ornamen
drop policy if exists "allow_public_read" on public.ornaments;
create policy "allow_public_read"
  on public.ornaments
  for select
  to anon, authenticated
  using (true);

-- Tidak ada policy insert/update/delete untuk anon/authenticated.
-- Penulisan & pergeseran hanya dilakukan via Vercel Serverless Functions (service_role).
-- Tabel ornament_secrets juga tidak memiliki policy publik sama sekali.

-- Aktifkan Realtime agar ornamen baru & yang digeser muncul langsung
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'ornaments'
  ) then
    alter publication supabase_realtime add table public.ornaments;
  end if;
end $$;
