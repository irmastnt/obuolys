-- DOWN for supabase/migrations/20261213131224_crm_schema.sql.
-- The Supabase CLI does not run this automatically. Run crm_rls_down first.
-- WARNING: deletes all CRM data. Only for local development or a deliberate rollback.
-- Reverse order: tables (dependents first; their triggers and indexes go with them), function, enum.
drop table if exists public.activities;
drop table if exists public.tasks;
drop table if exists public.notes;
drop table if exists public.deals;
drop table if exists public.contacts;
drop table if exists public.companies;
drop function if exists public.set_updated_at();
drop type if exists public.deal_stage;
