-- Business directory: private prospect tracking + businesses that claim a public BidBro profile.
-- Google Maps terms: only place IDs may be stored long-term, so prospects hold place_id + our own outreach fields.

create table public.business_prospects (
  place_id text primary key,
  trade text not null,
  city text not null,
  status text not null default 'new' check (status in ('new', 'contacted', 'interested', 'claimed', 'not_a_fit', 'do_not_contact')),
  note text,
  contacted_at timestamptz,
  updated_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger business_prospects_updated before update on public.business_prospects for each row execute function public.set_updated_at();
alter table public.business_prospects enable row level security;
alter table public.business_prospects force row level security;
create policy prospects_admin on public.business_prospects for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

-- A claimed profile is the business's own data (entered by the owner), so it can be stored and searched.
create table public.business_profiles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid unique references public.organizations(id) on delete cascade,
  owner_user_id uuid not null references public.users(id) on delete cascade,
  google_place_id text unique,             -- optional link to the business's Google Maps listing
  name text not null check (length(name) between 2 and 160),
  trades text[] not null default '{}',
  styles text[] not null default '{}',     -- slugs from the Inspiration library
  cities_served text[] not null default '{}',
  summary text check (length(summary) <= 2000),
  website text,
  phone text,
  license_number text,
  status text not null default 'pending' check (status in ('pending', 'verified', 'suspended')),
  search tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index business_profiles_search_idx on public.business_profiles using gin(search);
create index business_profiles_cities_idx on public.business_profiles using gin(cities_served);
create trigger business_profiles_updated before update on public.business_profiles for each row execute function public.set_updated_at();
create or replace function public.business_profiles_search() returns trigger language plpgsql as $$
begin
  new.search := to_tsvector('english', new.name || ' ' || coalesce(new.summary, '') || ' ' || array_to_string(new.trades, ' ') || ' ' || array_to_string(new.styles, ' '));
  return new;
end $$;
create trigger business_profiles_search before insert or update on public.business_profiles for each row execute function public.business_profiles_search();
alter table public.business_profiles enable row level security;
alter table public.business_profiles force row level security;
create policy profiles_public_read on public.business_profiles for select to anon, authenticated using (status = 'verified' or owner_user_id = auth.uid() or public.is_platform_admin());
create policy profiles_owner_insert on public.business_profiles for insert to authenticated with check (owner_user_id = auth.uid() and status = 'pending');
create policy profiles_owner_update on public.business_profiles for update to authenticated
  using (owner_user_id = auth.uid() or public.is_platform_admin())
  with check ((owner_user_id = auth.uid() and status <> 'verified') or public.is_platform_admin());

-- Semantic retrieval over member profiles (RAG): embeddings column when pgvector is available (Supabase has it).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'vector') then
    create extension if not exists vector;
    alter table public.business_profiles add column embedding vector(768);
    create index business_profiles_embedding_idx on public.business_profiles using hnsw (embedding vector_cosine_ops);
  end if;
end $$;
