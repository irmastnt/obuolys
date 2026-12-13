-- Keep activity history when a contact or company is deleted (Codex review of task 7, user decision A,
-- 2026-12-13). Before: on delete cascade removed every earlier entry linked to the deleted parent.
-- Now the link is cleared and the entry stays (e.g. a deleted contact's deals stay on the company page).
-- DOWN: supabase/rollbacks/20261213200314_activities_keep_history_down.sql
alter table public.activities
  drop constraint activities_contact_id_fkey,
  add constraint activities_contact_id_fkey
    foreign key (contact_id) references public.contacts (id) on delete set null,
  drop constraint activities_company_id_fkey,
  add constraint activities_company_id_fkey
    foreign key (company_id) references public.companies (id) on delete set null;
