-- Row Level Security for the Mini CRM (FR-5, FR-5a, FR-5b; design 6.2).
-- DOWN: supabase/rollbacks/20261213131251_crm_rls_down.sql
--
-- Rule: a signed-in user sees and changes only rows where user_id = their id.
-- (select auth.uid()) is evaluated once per query, not once per row (Supabase recommendation).
--
-- FR-5a: a foreign key check skips RLS, so the insert/update checks below also require that a
-- linked company/contact is visible to the user. The EXISTS subquery is itself filtered by the
-- linked table's RLS, so it only finds the user's own rows.

alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.deals enable row level security;
alter table public.notes enable row level security;
alter table public.tasks enable row level security;
alter table public.activities enable row level security;

-- Table privileges: anon gets nothing (FR-5b); authenticated gets only what the policies need.
-- Supabase grants ALL (incl. TRUNCATE, which skips RLS) by default, so revoke first.
revoke all on public.companies, public.contacts, public.deals, public.notes, public.tasks,
  public.activities from anon, authenticated;
grant select, insert, update, delete on public.companies, public.contacts, public.deals,
  public.notes, public.tasks to authenticated;
grant select on public.activities to authenticated;

-- companies (no links)
create policy "companies_select_own" on public.companies for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "companies_insert_own" on public.companies for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "companies_update_own" on public.companies for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "companies_delete_own" on public.companies for delete to authenticated
  using ((select auth.uid()) = user_id);

-- contacts (link: company_id)
create policy "contacts_select_own" on public.contacts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "contacts_insert_own" on public.contacts for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (company_id is null
      or exists (select 1 from public.companies c where c.id = contacts.company_id))
  );
create policy "contacts_update_own" on public.contacts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (company_id is null
      or exists (select 1 from public.companies c where c.id = contacts.company_id))
  );
create policy "contacts_delete_own" on public.contacts for delete to authenticated
  using ((select auth.uid()) = user_id);

-- deals (links: contact_id, company_id)
create policy "deals_select_own" on public.deals for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "deals_insert_own" on public.deals for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (contact_id is null
      or exists (select 1 from public.contacts c where c.id = deals.contact_id))
    and (company_id is null
      or exists (select 1 from public.companies co where co.id = deals.company_id))
  );
create policy "deals_update_own" on public.deals for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (contact_id is null
      or exists (select 1 from public.contacts c where c.id = deals.contact_id))
    and (company_id is null
      or exists (select 1 from public.companies co where co.id = deals.company_id))
  );
create policy "deals_delete_own" on public.deals for delete to authenticated
  using ((select auth.uid()) = user_id);

-- notes (link: contact_id, required)
create policy "notes_select_own" on public.notes for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "notes_insert_own" on public.notes for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.contacts c where c.id = notes.contact_id)
  );
create policy "notes_update_own" on public.notes for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.contacts c where c.id = notes.contact_id)
  );
create policy "notes_delete_own" on public.notes for delete to authenticated
  using ((select auth.uid()) = user_id);

-- tasks (link: contact_id, required)
create policy "tasks_select_own" on public.tasks for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "tasks_insert_own" on public.tasks for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.contacts c where c.id = tasks.contact_id)
  );
create policy "tasks_update_own" on public.tasks for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.contacts c where c.id = tasks.contact_id)
  );
create policy "tasks_delete_own" on public.tasks for delete to authenticated
  using ((select auth.uid()) = user_id);

-- activities: read only. Rows are written by security definer triggers (task 7).
create policy "activities_select_own" on public.activities for select to authenticated
  using ((select auth.uid()) = user_id);
