-- Mini CRM schema (FR-4, FR-4a; design 6.1). RLS is turned on in the next migration (crm_rls).
-- DOWN: supabase/rollbacks/20261213131224_crm_schema_down.sql

create type public.deal_stage as enum ('new', 'contacted', 'negotiation', 'won', 'lost');

-- Keeps updated_at current on every UPDATE.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  website text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  first_name text not null,
  last_name text,
  email text,
  phone text,
  company_id uuid references public.companies (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- "Contact, company or both" (design 6.1) is checked in the app (lib/validation/deal.ts), not here:
-- a DB check would block deleting the last linked contact/company (on delete set null).
create table public.deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  amount numeric(12, 2) check (amount >= 0),
  stage public.deal_stage not null default 'new',
  contact_id uuid references public.contacts (id) on delete set null,
  company_id uuid references public.companies (id) on delete set null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  title text not null,
  due_date date,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Written by DB triggers (task 7); users only read it.
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id uuid references public.contacts (id) on delete cascade,
  company_id uuid references public.companies (id) on delete cascade,
  entity_type text not null check (entity_type in ('company', 'contact', 'deal', 'note', 'task')),
  entity_id uuid not null,
  action text not null check (action in ('created', 'updated', 'deleted', 'stage_changed')),
  summary text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes: user_id (RLS filter) and every foreign key.
create index companies_user_id_idx on public.companies (user_id);
create index contacts_user_id_idx on public.contacts (user_id);
create index contacts_company_id_idx on public.contacts (company_id);
create index deals_user_id_idx on public.deals (user_id);
create index deals_contact_id_idx on public.deals (contact_id);
create index deals_company_id_idx on public.deals (company_id);
create index notes_user_id_idx on public.notes (user_id);
create index notes_contact_id_idx on public.notes (contact_id);
create index tasks_user_id_idx on public.tasks (user_id);
create index tasks_contact_id_idx on public.tasks (contact_id);
create index activities_user_id_idx on public.activities (user_id);
create index activities_contact_id_idx on public.activities (contact_id);
create index activities_company_id_idx on public.activities (company_id);

create trigger companies_set_updated_at before update on public.companies
  for each row execute function public.set_updated_at();
create trigger contacts_set_updated_at before update on public.contacts
  for each row execute function public.set_updated_at();
create trigger deals_set_updated_at before update on public.deals
  for each row execute function public.set_updated_at();
create trigger notes_set_updated_at before update on public.notes
  for each row execute function public.set_updated_at();
create trigger tasks_set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();
create trigger activities_set_updated_at before update on public.activities
  for each row execute function public.set_updated_at();
