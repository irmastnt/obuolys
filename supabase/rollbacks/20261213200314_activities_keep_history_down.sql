-- DOWN for supabase/migrations/20261213200314_activities_keep_history.sql.
-- The Supabase CLI does not run this automatically. Deletes nothing now; afterwards deleting a
-- contact or company again removes its linked history (on delete cascade).
alter table public.activities
  drop constraint activities_contact_id_fkey,
  add constraint activities_contact_id_fkey
    foreign key (contact_id) references public.contacts (id) on delete cascade,
  drop constraint activities_company_id_fkey,
  add constraint activities_company_id_fkey
    foreign key (company_id) references public.companies (id) on delete cascade;
