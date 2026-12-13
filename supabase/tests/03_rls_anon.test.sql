-- FR-5b: a visitor who is not signed in (role anon) gets nothing from the CRM tables.
begin;
select plan(26);

-- No table privilege for anon and no policy for anyone but authenticated.
select is_empty($$select t from unnest(array['companies','contacts','deals','notes','tasks','activities']) t
    where has_table_privilege('anon', 'public.' || t, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')$$,
  'anon holds no privilege on CRM tables (direct, PUBLIC or inherited)');
select is_empty($$select tablename, policyname from pg_policies
    where schemaname = 'public' and roles <> '{authenticated}'
      and tablename in ('companies','contacts','deals','notes','tasks','activities')$$,
  'no policy targets anon or public');

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local');
insert into public.companies (id, user_id, name) values
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'A company');

set local role anon;
select throws_ok($$select * from public.companies$$,  '42501', null, 'anon cannot read companies');
select throws_ok($$select * from public.contacts$$,   '42501', null, 'anon cannot read contacts');
select throws_ok($$select * from public.deals$$,      '42501', null, 'anon cannot read deals');
select throws_ok($$select * from public.notes$$,      '42501', null, 'anon cannot read notes');
select throws_ok($$select * from public.tasks$$,      '42501', null, 'anon cannot read tasks');
select throws_ok($$select * from public.activities$$, '42501', null, 'anon cannot read activities');
select throws_ok($$insert into public.companies (user_id, name)
    values ('00000000-0000-0000-0000-00000000000a', 'x')$$,
  '42501', null, 'anon cannot insert companies');
select throws_ok($$update public.companies set name = 'x'$$, '42501', null, 'anon cannot update companies');
select throws_ok($$delete from public.companies$$, '42501', null, 'anon cannot delete companies');
select throws_ok($$insert into public.contacts (first_name) values ('x')$$, '42501', null, 'anon cannot insert contacts');
select throws_ok($$update public.contacts set first_name = 'x'$$, '42501', null, 'anon cannot update contacts');
select throws_ok($$delete from public.contacts$$, '42501', null, 'anon cannot delete contacts');
select throws_ok($$insert into public.deals (title) values ('x')$$, '42501', null, 'anon cannot insert deals');
select throws_ok($$update public.deals set title = 'x'$$, '42501', null, 'anon cannot update deals');
select throws_ok($$delete from public.deals$$, '42501', null, 'anon cannot delete deals');
select throws_ok($$insert into public.notes (contact_id, body) values ('20000000-0000-0000-0000-00000000000a', 'x')$$, '42501', null, 'anon cannot insert notes');
select throws_ok($$update public.notes set body = 'x'$$, '42501', null, 'anon cannot update notes');
select throws_ok($$delete from public.notes$$, '42501', null, 'anon cannot delete notes');
select throws_ok($$insert into public.tasks (contact_id, title) values ('20000000-0000-0000-0000-00000000000a', 'x')$$, '42501', null, 'anon cannot insert tasks');
select throws_ok($$update public.tasks set title = 'x'$$, '42501', null, 'anon cannot update tasks');
select throws_ok($$delete from public.tasks$$, '42501', null, 'anon cannot delete tasks');
select throws_ok($$insert into public.activities (entity_type, entity_id, action, summary) values ('company', '10000000-0000-0000-0000-00000000000a', 'created', 'x')$$, '42501', null, 'anon cannot insert activities');
select throws_ok($$update public.activities set summary = 'x'$$, '42501', null, 'anon cannot update activities');
select throws_ok($$delete from public.activities$$, '42501', null, 'anon cannot delete activities');

select * from finish();
rollback;
