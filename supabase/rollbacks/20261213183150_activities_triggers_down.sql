-- DOWN for supabase/migrations/20261213183150_activities_triggers.sql.
-- The Supabase CLI does not run this automatically. History rows already written stay;
-- changes simply stop being logged.
drop trigger if exists companies_log_activity on public.companies;
drop trigger if exists contacts_log_activity on public.contacts;
drop trigger if exists deals_log_activity on public.deals;
drop trigger if exists notes_log_activity on public.notes;
drop trigger if exists tasks_log_activity on public.tasks;
drop function if exists public.log_activity();
drop function if exists public.activity_summary(text, jsonb, text);
drop function if exists public.deal_stage_label(text);
drop function if exists public.activity_parent_deleted(jsonb);
