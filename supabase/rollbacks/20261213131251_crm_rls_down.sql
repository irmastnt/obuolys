-- DOWN for supabase/migrations/20261213131251_crm_rls.sql.
-- The Supabase CLI does not run this automatically. No data is deleted.
-- WARNING: restores the Supabase default grants with RLS OFF, i.e. the tables become readable
-- through the API. Run crm_schema_down right after, or never expose the API in between.
drop policy if exists "activities_select_own" on public.activities;

drop policy if exists "tasks_delete_own" on public.tasks;
drop policy if exists "tasks_update_own" on public.tasks;
drop policy if exists "tasks_insert_own" on public.tasks;
drop policy if exists "tasks_select_own" on public.tasks;

drop policy if exists "notes_delete_own" on public.notes;
drop policy if exists "notes_update_own" on public.notes;
drop policy if exists "notes_insert_own" on public.notes;
drop policy if exists "notes_select_own" on public.notes;

drop policy if exists "deals_delete_own" on public.deals;
drop policy if exists "deals_update_own" on public.deals;
drop policy if exists "deals_insert_own" on public.deals;
drop policy if exists "deals_select_own" on public.deals;

drop policy if exists "contacts_delete_own" on public.contacts;
drop policy if exists "contacts_update_own" on public.contacts;
drop policy if exists "contacts_insert_own" on public.contacts;
drop policy if exists "contacts_select_own" on public.contacts;

drop policy if exists "companies_delete_own" on public.companies;
drop policy if exists "companies_update_own" on public.companies;
drop policy if exists "companies_insert_own" on public.companies;
drop policy if exists "companies_select_own" on public.companies;

grant all on public.companies, public.contacts, public.deals, public.notes, public.tasks,
  public.activities to anon, authenticated;

alter table public.activities disable row level security;
alter table public.tasks disable row level security;
alter table public.notes disable row level security;
alter table public.deals disable row level security;
alter table public.contacts disable row level security;
alter table public.companies disable row level security;
