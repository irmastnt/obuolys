-- Smoke test: pgTAP runs against the local Supabase database.
begin;
select plan(1);

select has_schema('public', 'public schema exists');

select * from finish();
rollback;
