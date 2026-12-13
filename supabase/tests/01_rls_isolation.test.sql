-- FR-5: two users, A and B. B must not see, create for A, change or delete A's rows
-- in any of the 6 CRM tables. Everything runs in one transaction that rolls back.
begin;
select plan(54);

-- Test data (as postgres, which bypasses RLS). ...0a = user A, ...0b = user B.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local');

insert into public.companies (id, user_id, name) values
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'A company'),
  ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'B company');
insert into public.contacts (id, user_id, first_name, company_id) values
  ('20000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'A contact', '10000000-0000-0000-0000-00000000000a'),
  ('20000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'B contact', '10000000-0000-0000-0000-00000000000b');
insert into public.deals (id, user_id, title, contact_id, company_id) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'A deal', '20000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a'),
  ('30000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'B deal', '20000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000b');
insert into public.notes (id, user_id, contact_id, body) values
  ('40000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 'A note'),
  ('40000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 'B note');
insert into public.tasks (id, user_id, contact_id, title) values
  ('50000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 'A task'),
  ('50000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 'B task');
insert into public.activities (id, user_id, contact_id, entity_type, entity_id, action, summary) values
  ('60000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 'contact', '20000000-0000-0000-0000-00000000000a', 'created', 'A activity'),
  ('60000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 'contact', '20000000-0000-0000-0000-00000000000b', 'created', 'B activity');

-- Structure: RLS on in all 6 tables; 4 policies x 5 tables + 1 on activities, all "to authenticated";
-- authenticated cannot TRUNCATE (TRUNCATE skips RLS).
select results_eq(
  $$select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relrowsecurity
      and c.relname in ('companies','contacts','deals','notes','tasks','activities')$$,
  array[6::bigint],
  'RLS is enabled on all 6 tables'
);
select results_eq(
  $$select count(*) from pg_policies
    where schemaname = 'public' and roles = '{authenticated}'
      and tablename in ('companies','contacts','deals','notes','tasks','activities')$$,
  array[21::bigint],
  '21 policies, all to authenticated'
);
select is_empty(
  $$select t from unnest(array['companies','contacts','deals','notes','tasks','activities']) t
    where has_table_privilege('authenticated', 'public.' || t, 'TRUNCATE')$$,
  'authenticated cannot truncate CRM tables'
);

-- From here on: signed in as user B.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';

-- companies
select results_eq($$select id from public.companies$$,
  array['10000000-0000-0000-0000-00000000000b'::uuid], 'companies: B sees only own rows');
select throws_ok($$insert into public.companies (user_id, name)
    values ('00000000-0000-0000-0000-00000000000a', 'x')$$,
  '42501', null, 'companies: B cannot insert a row for A');
select results_eq($$insert into public.companies (name) values ('B company 2') returning user_id$$,
  array['00000000-0000-0000-0000-00000000000b'::uuid], 'companies: B inserts own row, user_id defaults to B');
select is_empty($$update public.companies set name = 'hacked'
    where id = '10000000-0000-0000-0000-00000000000a' returning id$$,
  'companies: B cannot update A rows');
select results_eq($$update public.companies set name = 'B company upd'
    where id = '10000000-0000-0000-0000-00000000000b' returning name$$,
  array['B company upd'], 'companies: B can update own row');
select throws_ok($$update public.companies set user_id = '00000000-0000-0000-0000-00000000000a'
    where id = '10000000-0000-0000-0000-00000000000b'$$,
  '42501', null, 'companies: B cannot hand own row over to A');
select is_empty($$delete from public.companies
    where id = '10000000-0000-0000-0000-00000000000a' returning id$$,
  'companies: B cannot delete A rows');
select results_eq($$delete from public.companies where name = 'B company 2' returning name$$,
  array['B company 2'], 'companies: B can delete own row');

-- contacts
select results_eq($$select id from public.contacts$$,
  array['20000000-0000-0000-0000-00000000000b'::uuid], 'contacts: B sees only own rows');
select throws_ok($$insert into public.contacts (user_id, first_name)
    values ('00000000-0000-0000-0000-00000000000a', 'x')$$,
  '42501', null, 'contacts: B cannot insert a row for A');
select results_eq($$insert into public.contacts (first_name) values ('B contact 2') returning user_id$$,
  array['00000000-0000-0000-0000-00000000000b'::uuid], 'contacts: B inserts own row, user_id defaults to B');
select is_empty($$update public.contacts set first_name = 'hacked'
    where id = '20000000-0000-0000-0000-00000000000a' returning id$$,
  'contacts: B cannot update A rows');
select results_eq($$update public.contacts set last_name = 'B last'
    where id = '20000000-0000-0000-0000-00000000000b' returning last_name$$,
  array['B last'], 'contacts: B can update own row');
select throws_ok($$update public.contacts set user_id = '00000000-0000-0000-0000-00000000000a'
    where id = '20000000-0000-0000-0000-00000000000b'$$,
  '42501', null, 'contacts: B cannot hand own row over to A');
select is_empty($$delete from public.contacts
    where id = '20000000-0000-0000-0000-00000000000a' returning id$$,
  'contacts: B cannot delete A rows');
select results_eq($$delete from public.contacts where first_name = 'B contact 2' returning first_name$$,
  array['B contact 2'], 'contacts: B can delete own row');

-- deals
select results_eq($$select id from public.deals$$,
  array['30000000-0000-0000-0000-00000000000b'::uuid], 'deals: B sees only own rows');
select throws_ok($$insert into public.deals (user_id, title)
    values ('00000000-0000-0000-0000-00000000000a', 'x')$$,
  '42501', null, 'deals: B cannot insert a row for A');
select results_eq($$insert into public.deals (title, company_id)
    values ('B deal 2', '10000000-0000-0000-0000-00000000000b') returning user_id$$,
  array['00000000-0000-0000-0000-00000000000b'::uuid], 'deals: B inserts own row, user_id defaults to B');
select is_empty($$update public.deals set title = 'hacked'
    where id = '30000000-0000-0000-0000-00000000000a' returning id$$,
  'deals: B cannot update A rows');
select results_eq($$update public.deals set title = 'B deal upd'
    where id = '30000000-0000-0000-0000-00000000000b' returning title$$,
  array['B deal upd'], 'deals: B can update own row');
select throws_ok($$update public.deals set user_id = '00000000-0000-0000-0000-00000000000a'
    where id = '30000000-0000-0000-0000-00000000000b'$$,
  '42501', null, 'deals: B cannot hand own row over to A');
select is_empty($$delete from public.deals
    where id = '30000000-0000-0000-0000-00000000000a' returning id$$,
  'deals: B cannot delete A rows');
select results_eq($$delete from public.deals where title = 'B deal 2' returning title$$,
  array['B deal 2'], 'deals: B can delete own row');

-- notes
select results_eq($$select id from public.notes$$,
  array['40000000-0000-0000-0000-00000000000b'::uuid], 'notes: B sees only own rows');
select throws_ok($$insert into public.notes (user_id, contact_id, body)
    values ('00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000b', 'x')$$,
  '42501', null, 'notes: B cannot insert a row for A');
select results_eq($$insert into public.notes (contact_id, body)
    values ('20000000-0000-0000-0000-00000000000b', 'B note 2') returning user_id$$,
  array['00000000-0000-0000-0000-00000000000b'::uuid], 'notes: B inserts own row, user_id defaults to B');
select is_empty($$update public.notes set body = 'hacked'
    where id = '40000000-0000-0000-0000-00000000000a' returning id$$,
  'notes: B cannot update A rows');
select results_eq($$update public.notes set body = 'B note upd'
    where id = '40000000-0000-0000-0000-00000000000b' returning body$$,
  array['B note upd'], 'notes: B can update own row');
select throws_ok($$update public.notes set user_id = '00000000-0000-0000-0000-00000000000a'
    where id = '40000000-0000-0000-0000-00000000000b'$$,
  '42501', null, 'notes: B cannot hand own row over to A');
select is_empty($$delete from public.notes
    where id = '40000000-0000-0000-0000-00000000000a' returning id$$,
  'notes: B cannot delete A rows');
select results_eq($$delete from public.notes where body = 'B note 2' returning body$$,
  array['B note 2'], 'notes: B can delete own row');

-- tasks
select results_eq($$select id from public.tasks$$,
  array['50000000-0000-0000-0000-00000000000b'::uuid], 'tasks: B sees only own rows');
select throws_ok($$insert into public.tasks (user_id, contact_id, title)
    values ('00000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000b', 'x')$$,
  '42501', null, 'tasks: B cannot insert a row for A');
select results_eq($$insert into public.tasks (contact_id, title)
    values ('20000000-0000-0000-0000-00000000000b', 'B task 2') returning user_id$$,
  array['00000000-0000-0000-0000-00000000000b'::uuid], 'tasks: B inserts own row, user_id defaults to B');
select is_empty($$update public.tasks set title = 'hacked'
    where id = '50000000-0000-0000-0000-00000000000a' returning id$$,
  'tasks: B cannot update A rows');
select results_eq($$update public.tasks set done = true
    where id = '50000000-0000-0000-0000-00000000000b' returning done$$,
  array[true], 'tasks: B can update own row');
select throws_ok($$update public.tasks set user_id = '00000000-0000-0000-0000-00000000000a'
    where id = '50000000-0000-0000-0000-00000000000b'$$,
  '42501', null, 'tasks: B cannot hand own row over to A');
select is_empty($$delete from public.tasks
    where id = '50000000-0000-0000-0000-00000000000a' returning id$$,
  'tasks: B cannot delete A rows');
select results_eq($$delete from public.tasks where title = 'B task 2' returning title$$,
  array['B task 2'], 'tasks: B can delete own row');

-- activities: read-only for users (rows are written by DB triggers, task 7).
-- Since task 7 the triggers also log the test data above, so check owners, not single ids.
select results_eq($$select distinct user_id from public.activities$$,
  array['00000000-0000-0000-0000-00000000000b'::uuid], 'activities: B sees only own rows');
select throws_ok($$insert into public.activities (entity_type, entity_id, action, summary)
    values ('contact', '20000000-0000-0000-0000-00000000000b', 'created', 'fake')$$,
  '42501', null, 'activities: B cannot insert, even for self');
select throws_ok($$update public.activities set summary = 'fake'
    where id = '60000000-0000-0000-0000-00000000000b'$$,
  '42501', null, 'activities: B cannot update, even own');
select throws_ok($$delete from public.activities
    where id = '60000000-0000-0000-0000-00000000000b'$$,
  '42501', null, 'activities: B cannot delete, even own');

-- Signed in as A: A's rows are untouched by everything B tried.
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select results_eq($$select name from public.companies$$, array['A company'], 'A company row intact');
select results_eq($$select first_name from public.contacts$$, array['A contact'], 'A contact row intact');
select results_eq($$select title from public.deals$$, array['A deal'], 'A deal row intact');
select results_eq($$select body from public.notes$$, array['A note'], 'A note row intact');
select results_eq($$select title from public.tasks$$, array['A task'], 'A task row intact');
select results_eq($$select summary from public.activities where id = '60000000-0000-0000-0000-00000000000a'$$,
  array['A activity'], 'A activity row intact');
select is_empty($$update public.companies set name = 'hacked'
    where id = '10000000-0000-0000-0000-00000000000b' returning id$$,
  'reverse direction: A cannot update B rows');

select * from finish();
rollback;
