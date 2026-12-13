-- FR-5a: a Postgres foreign key check skips RLS, so without extra policy checks user B
-- could attach A's contact or company to B's own rows (and see A's data through joins).
-- 5 relations x (insert + update) = 10 cases, each must be rejected by RLS.
begin;
select plan(21);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local');
insert into public.companies (id, user_id, name) values
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'A company'),
  ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'B company');
insert into public.contacts (id, user_id, first_name) values
  ('20000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'A contact'),
  ('20000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'B contact'),
  ('20000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000b', 'B contact 2');
insert into public.deals (id, user_id, title) values
  ('30000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'B deal');
insert into public.notes (id, user_id, contact_id, body) values
  ('40000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 'B note');
insert into public.tasks (id, user_id, contact_id, title) values
  ('50000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 'B task');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';

-- Positive controls: each of the 10 cases below has a matching success with B's OWN record,
-- so the rejections prove the ownership rule, not a broken table.
select results_eq($$insert into public.contacts (first_name, company_id) values ('B contact 3', '10000000-0000-0000-0000-00000000000b') returning company_id$$,
  array['10000000-0000-0000-0000-00000000000b'::uuid], 'own insert: contacts.company_id');
select results_eq($$insert into public.deals (title, contact_id) values ('B deal 2', '20000000-0000-0000-0000-00000000000b') returning contact_id$$,
  array['20000000-0000-0000-0000-00000000000b'::uuid], 'own insert: deals.contact_id');
select results_eq($$insert into public.deals (title, company_id) values ('B deal 3', '10000000-0000-0000-0000-00000000000b') returning company_id$$,
  array['10000000-0000-0000-0000-00000000000b'::uuid], 'own insert: deals.company_id');
select results_eq($$insert into public.notes (contact_id, body) values ('20000000-0000-0000-0000-00000000000b', 'B note 2') returning contact_id$$,
  array['20000000-0000-0000-0000-00000000000b'::uuid], 'own insert: notes.contact_id');
select results_eq($$insert into public.tasks (contact_id, title) values ('20000000-0000-0000-0000-00000000000b', 'B task 2') returning contact_id$$,
  array['20000000-0000-0000-0000-00000000000b'::uuid], 'own insert: tasks.contact_id');
select results_eq($$update public.contacts set company_id = '10000000-0000-0000-0000-00000000000b'
    where id = '20000000-0000-0000-0000-00000000000b' returning company_id$$,
  array['10000000-0000-0000-0000-00000000000b'::uuid], 'own update: contacts.company_id');
select results_eq($$update public.deals set contact_id = '20000000-0000-0000-0000-00000000000b'
    where id = '30000000-0000-0000-0000-00000000000b' returning contact_id$$,
  array['20000000-0000-0000-0000-00000000000b'::uuid], 'own update: deals.contact_id');
select results_eq($$update public.deals set company_id = '10000000-0000-0000-0000-00000000000b'
    where id = '30000000-0000-0000-0000-00000000000b' returning company_id$$,
  array['10000000-0000-0000-0000-00000000000b'::uuid], 'own update: deals.company_id');
select results_eq($$update public.notes set contact_id = '20000000-0000-0000-0000-00000000000c'
    where id = '40000000-0000-0000-0000-00000000000b' returning contact_id$$,
  array['20000000-0000-0000-0000-00000000000c'::uuid], 'own update: notes.contact_id');
select results_eq($$update public.tasks set contact_id = '20000000-0000-0000-0000-00000000000c'
    where id = '50000000-0000-0000-0000-00000000000b' returning contact_id$$,
  array['20000000-0000-0000-0000-00000000000c'::uuid], 'own update: tasks.contact_id');

-- INSERT with A's id (5 cases).
select throws_ok($$insert into public.contacts (first_name, company_id)
    values ('x', '10000000-0000-0000-0000-00000000000a')$$,
  '42501', 'new row violates row-level security policy for table "contacts"',
  'insert: contacts.company_id cannot point to A company');
select throws_ok($$insert into public.deals (title, contact_id)
    values ('x', '20000000-0000-0000-0000-00000000000a')$$,
  '42501', 'new row violates row-level security policy for table "deals"',
  'insert: deals.contact_id cannot point to A contact');
select throws_ok($$insert into public.deals (title, company_id)
    values ('x', '10000000-0000-0000-0000-00000000000a')$$,
  '42501', 'new row violates row-level security policy for table "deals"',
  'insert: deals.company_id cannot point to A company');
select throws_ok($$insert into public.notes (contact_id, body)
    values ('20000000-0000-0000-0000-00000000000a', 'x')$$,
  '42501', 'new row violates row-level security policy for table "notes"',
  'insert: notes.contact_id cannot point to A contact');
select throws_ok($$insert into public.tasks (contact_id, title)
    values ('20000000-0000-0000-0000-00000000000a', 'x')$$,
  '42501', 'new row violates row-level security policy for table "tasks"',
  'insert: tasks.contact_id cannot point to A contact');

-- UPDATE of B's own row to A's id (5 cases).
select throws_ok($$update public.contacts set company_id = '10000000-0000-0000-0000-00000000000a'
    where id = '20000000-0000-0000-0000-00000000000b'$$,
  '42501', 'new row violates row-level security policy for table "contacts"',
  'update: contacts.company_id cannot point to A company');
select throws_ok($$update public.deals set contact_id = '20000000-0000-0000-0000-00000000000a'
    where id = '30000000-0000-0000-0000-00000000000b'$$,
  '42501', 'new row violates row-level security policy for table "deals"',
  'update: deals.contact_id cannot point to A contact');
select throws_ok($$update public.deals set company_id = '10000000-0000-0000-0000-00000000000a'
    where id = '30000000-0000-0000-0000-00000000000b'$$,
  '42501', 'new row violates row-level security policy for table "deals"',
  'update: deals.company_id cannot point to A company');
select throws_ok($$update public.notes set contact_id = '20000000-0000-0000-0000-00000000000a'
    where id = '40000000-0000-0000-0000-00000000000b'$$,
  '42501', 'new row violates row-level security policy for table "notes"',
  'update: notes.contact_id cannot point to A contact');
select throws_ok($$update public.tasks set contact_id = '20000000-0000-0000-0000-00000000000a'
    where id = '50000000-0000-0000-0000-00000000000b'$$,
  '42501', 'new row violates row-level security policy for table "tasks"',
  'update: tasks.contact_id cannot point to A contact');

-- As postgres (sees everything): no B row links to anything owned by A.
reset role;
select is_empty($$
  select 'contacts' from public.contacts c join public.companies co on co.id = c.company_id
    where c.user_id <> co.user_id
  union all
  select 'deals.contact' from public.deals d join public.contacts c on c.id = d.contact_id
    where d.user_id <> c.user_id
  union all
  select 'deals.company' from public.deals d join public.companies co on co.id = d.company_id
    where d.user_id <> co.user_id
  union all
  select 'notes' from public.notes n join public.contacts c on c.id = n.contact_id
    where n.user_id <> c.user_id
  union all
  select 'tasks' from public.tasks t join public.contacts c on c.id = t.contact_id
    where t.user_id <> c.user_id$$,
  'no row links to another user''s company or contact');

select * from finish();
rollback;
