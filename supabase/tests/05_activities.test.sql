-- FR-6: activity history written by AFTER triggers (public.log_activity, security definer).
-- Rules tested: (1) a delete entry never points at the row being deleted; (2) only meaningful
-- updates are logged, FK cascades (set null / cascade delete) write nothing; (3) the deal entry
-- sees the company filled by the FR-6a BEFORE trigger. Plus isolation between users.
-- Ids: ...0a / ...0b = users A / B; c* companies, k* contacts, d* deals, n* notes, t* tasks.
begin;
select plan(47);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local');

-- Structure: one security definer function with an empty search_path, on all 5 tables.
select has_function('public', 'log_activity', 'log_activity exists');
select is((select prosecdef from pg_proc where proname = 'log_activity'),
  true, 'log_activity is security definer');
select ok((select proconfig @> array['search_path=""'] from pg_proc where proname = 'log_activity'),
  'log_activity has search_path = ''''');
select is(
  (select array_agg(c.relname::text collate "default" order by c.relname) from pg_trigger t
    join pg_class c on c.oid = t.tgrelid join pg_proc p on p.oid = t.tgfoid
    where p.proname = 'log_activity' and not t.tgisinternal),
  array['companies','contacts','deals','notes','tasks'],
  'log_activity runs on the 5 CRM tables');
select is(
  (select array_agg(conname::text collate "default" || ':' || confdeltype::text order by conname) from pg_constraint
    where conrelid = 'public.activities'::regclass and contype = 'f' and conname <> 'activities_user_id_fkey'),
  array['activities_company_id_fkey:n', 'activities_contact_id_fkey:n'],
  'history links to a contact or company are set null on delete, so history is kept');

select is_empty(
  $$select r || ' / ' || f from unnest(array['anon', 'authenticated']) r,
    unnest(array['public.log_activity()', 'public.activity_summary(text,jsonb,text)',
      'public.deal_stage_label(text)', 'public.activity_parent_deleted(jsonb)']) f
    where has_function_privilege(r, f, 'execute')$$,
  'anon and authenticated cannot execute the history functions');

select is_empty(
  $$select t.tgname from pg_trigger t join pg_proc p on p.oid = t.tgfoid
    where p.proname = 'log_activity' and (t.tgtype & 2) <> 0$$,
  'all log_activity triggers are AFTER triggers (rule 3)');
select is(
  array(select public.deal_stage_label(s::text) from unnest(enum_range(null::public.deal_stage)) s),
  array['Naujas', 'Susisiekta', 'Derybos', 'Laimėtas', 'Pralaimėtas'],
  'stage labels match lib/deals.ts STAGES for every enum value');
select is(public.activity_summary('notes', jsonb_build_object('body', repeat('a', 61))),
  'Užrašas: ' || repeat('a', 60) || '…', 'a long note is cut to 60 characters with …');

-- User A creates one company (A's only history row).
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
insert into public.companies (name) values ('A company');

-- From here on: user B.
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';

-- created
insert into public.companies (id, name) values ('c0000000-0000-0000-0000-0000000000c1', 'Alfa');
insert into public.contacts (id, first_name, last_name, company_id) values
  ('a0000000-0000-0000-0000-0000000000a1', 'Jonas', 'Jonaitis', 'c0000000-0000-0000-0000-0000000000c1');
insert into public.deals (id, title, contact_id) values
  ('d0000000-0000-0000-0000-0000000000d1', 'Svetainė', 'a0000000-0000-0000-0000-0000000000a1');
insert into public.notes (id, contact_id, body) values
  ('e0000000-0000-0000-0000-0000000000e1', 'a0000000-0000-0000-0000-0000000000a1', 'Paskambinti rytoj');
insert into public.tasks (id, contact_id, title) values
  ('f0000000-0000-0000-0000-0000000000f1', 'a0000000-0000-0000-0000-0000000000a1', 'Išsiųsti pasiūlymą');

select results_eq(
  $$select user_id, entity_type, company_id, contact_id, summary from public.activities
    where entity_id = 'c0000000-0000-0000-0000-0000000000c1' and action = 'created'$$,
  $$values ('00000000-0000-0000-0000-00000000000b'::uuid, 'company', 'c0000000-0000-0000-0000-0000000000c1'::uuid,
    null::uuid, 'Įmonė „Alfa“')$$,
  'company created: owner, link to itself, Lithuanian summary');
select results_eq(
  $$select contact_id, company_id, summary from public.activities
    where entity_id = 'a0000000-0000-0000-0000-0000000000a1' and action = 'created'$$,
  $$values ('a0000000-0000-0000-0000-0000000000a1'::uuid, 'c0000000-0000-0000-0000-0000000000c1'::uuid,
    'Kontaktas „Jonas Jonaitis“')$$,
  'contact created: linked to the contact and its company');
select results_eq(
  $$select contact_id, company_id, summary from public.activities
    where entity_id = 'd0000000-0000-0000-0000-0000000000d1' and action = 'created'$$,
  $$values ('a0000000-0000-0000-0000-0000000000a1'::uuid, 'c0000000-0000-0000-0000-0000000000c1'::uuid,
    'Sandoris „Svetainė“')$$,
  'deal created: gets the company filled by the FR-6a BEFORE trigger (rule 3)');
select results_eq(
  $$select contact_id, summary from public.activities
    where entity_id = 'e0000000-0000-0000-0000-0000000000e1' and action = 'created'$$,
  $$values ('a0000000-0000-0000-0000-0000000000a1'::uuid, 'Užrašas: Paskambinti rytoj')$$,
  'note created: linked to its contact');
select results_eq(
  $$select contact_id, summary from public.activities
    where entity_id = 'f0000000-0000-0000-0000-0000000000f1' and action = 'created'$$,
  $$values ('a0000000-0000-0000-0000-0000000000a1'::uuid, 'Užduotis „Išsiųsti pasiūlymą“')$$,
  'task created: linked to its contact');

-- updated: only meaningful changes (rule 2)
update public.companies set name = name where id = 'c0000000-0000-0000-0000-0000000000c1';
select is_empty($$select 1 from public.activities
    where entity_id = 'c0000000-0000-0000-0000-0000000000c1' and action = 'updated'$$,
  'update that changes nothing (only updated_at) is not logged');
update public.companies set name = 'Alfa UAB' where id = 'c0000000-0000-0000-0000-0000000000c1';
select results_eq($$select summary from public.activities
    where entity_id = 'c0000000-0000-0000-0000-0000000000c1' and action = 'updated'$$,
  $$values ('Įmonė „Alfa UAB“')$$, 'company rename is logged once with the new name');
update public.contacts set phone = '+37060000000' where id = 'a0000000-0000-0000-0000-0000000000a1';
select results_eq($$select count(*) from public.activities
    where entity_id = 'a0000000-0000-0000-0000-0000000000a1' and action = 'updated'$$,
  array[1::bigint], 'contact phone change is logged');
update public.notes set body = 'Paskambinti poryt' where id = 'e0000000-0000-0000-0000-0000000000e1';
select results_eq($$select count(*) from public.activities
    where entity_id = 'e0000000-0000-0000-0000-0000000000e1' and action = 'updated'$$,
  array[1::bigint], 'note edit is logged');
update public.tasks set done = true where id = 'f0000000-0000-0000-0000-0000000000f1';
select results_eq($$select count(*) from public.activities
    where entity_id = 'f0000000-0000-0000-0000-0000000000f1' and action = 'updated'$$,
  array[1::bigint], 'marking a task done is logged');

-- deals: stage -> stage_changed; position only -> nothing; title -> updated
update public.deals set stage = 'negotiation', position = 3 where id = 'd0000000-0000-0000-0000-0000000000d1';
select results_eq($$select action, summary from public.activities
    where entity_id = 'd0000000-0000-0000-0000-0000000000d1' and action <> 'created'$$,
  $$values ('stage_changed', 'Sandoris „Svetainė“: Naujas → Derybos')$$,
  'moving a deal to another column is one stage_changed entry');
select results_eq($$select contact_id, company_id from public.activities
    where entity_id = 'd0000000-0000-0000-0000-0000000000d1' and action = 'stage_changed'$$,
  $$values ('a0000000-0000-0000-0000-0000000000a1'::uuid, 'c0000000-0000-0000-0000-0000000000c1'::uuid)$$,
  'stage_changed entry is linked to the deal''s contact and company');
update public.deals set position = 7 where id = 'd0000000-0000-0000-0000-0000000000d1';
select results_eq($$select count(*) from public.activities
    where entity_id = 'd0000000-0000-0000-0000-0000000000d1' and action <> 'created'$$,
  array[1::bigint], 'reordering inside a column (position only) is not logged');
update public.deals set title = 'Nauja svetainė' where id = 'd0000000-0000-0000-0000-0000000000d1';
select results_eq($$select count(*) from public.activities
    where entity_id = 'd0000000-0000-0000-0000-0000000000d1' and action = 'updated'$$,
  array[1::bigint], 'deal title change is logged as updated');

-- deleted: the entry keeps the parents, never the deleted row itself (rule 1)
select lives_ok($$delete from public.notes where id = 'e0000000-0000-0000-0000-0000000000e1'$$,
  'deleting a note works');
select results_eq($$select contact_id from public.activities
    where entity_id = 'e0000000-0000-0000-0000-0000000000e1' and action = 'deleted'$$,
  array['a0000000-0000-0000-0000-0000000000a1'::uuid], 'note deleted: still linked to its contact');
select lives_ok($$delete from public.deals where id = 'd0000000-0000-0000-0000-0000000000d1'$$,
  'deleting a deal works');
select results_eq($$select contact_id, company_id from public.activities
    where entity_id = 'd0000000-0000-0000-0000-0000000000d1' and action = 'deleted'$$,
  $$values ('a0000000-0000-0000-0000-0000000000a1'::uuid, 'c0000000-0000-0000-0000-0000000000c1'::uuid)$$,
  'deal deleted: still linked to its contact and company');

-- Deleting a contact cascades to its notes and tasks and sets null on its deals.
insert into public.notes (id, contact_id, body) values
  ('e0000000-0000-0000-0000-0000000000e2', 'a0000000-0000-0000-0000-0000000000a1', 'Antras');
insert into public.deals (id, title, contact_id) values
  ('d0000000-0000-0000-0000-0000000000d2', 'Logotipas', 'a0000000-0000-0000-0000-0000000000a1');
select lives_ok($$delete from public.contacts where id = 'a0000000-0000-0000-0000-0000000000a1'$$,
  'deleting a contact with notes, tasks and deals works');
select results_eq($$select contact_id, company_id, summary from public.activities
    where entity_id = 'a0000000-0000-0000-0000-0000000000a1' and action = 'deleted'$$,
  $$values (null::uuid, 'c0000000-0000-0000-0000-0000000000c1'::uuid, 'Kontaktas „Jonas Jonaitis“')$$,
  'contact deleted: entry has only the company, not the deleted contact');
select results_eq($$select contact_id, company_id from public.activities
    where entity_id = 'd0000000-0000-0000-0000-0000000000d1' and action = 'stage_changed'$$,
  $$values (null::uuid, 'c0000000-0000-0000-0000-0000000000c1'::uuid)$$,
  'earlier deal history of a deleted contact is kept and stays on the company page');
select results_eq($$select count(*) from public.activities
    where entity_id = 'e0000000-0000-0000-0000-0000000000e1'$$,
  array[3::bigint], 'earlier note history of a deleted contact is kept (created, updated, deleted)');
select is_empty($$select 1 from public.activities where entity_id in
    ('e0000000-0000-0000-0000-0000000000e2', 'f0000000-0000-0000-0000-0000000000f1')
    and action = 'deleted'$$,
  'notes and tasks removed by the contact cascade are not logged');
select is_empty($$select 1 from public.activities
    where entity_id = 'd0000000-0000-0000-0000-0000000000d2' and action <> 'created'$$,
  'deal whose contact was set null by the cascade is not logged');

-- Deleting a company sets null on its contacts and deals.
insert into public.companies (id, name) values ('c0000000-0000-0000-0000-0000000000c2', 'Beta');
insert into public.contacts (id, first_name, company_id) values
  ('a0000000-0000-0000-0000-0000000000a2', 'Ona', 'c0000000-0000-0000-0000-0000000000c2');
insert into public.deals (id, title, company_id) values
  ('d0000000-0000-0000-0000-0000000000d3', 'Reklama', 'c0000000-0000-0000-0000-0000000000c2');
select lives_ok($$delete from public.companies where id = 'c0000000-0000-0000-0000-0000000000c2'$$,
  'deleting a company with contacts and deals works');
select results_eq($$select contact_id, company_id, summary from public.activities
    where entity_id = 'c0000000-0000-0000-0000-0000000000c2' and action = 'deleted'$$,
  $$values (null::uuid, null::uuid, 'Įmonė „Beta“')$$,
  'company deleted: entry has no link to the deleted company');
select results_eq($$select contact_id, company_id from public.activities
    where entity_id = 'a0000000-0000-0000-0000-0000000000a2' and action = 'created'$$,
  $$values ('a0000000-0000-0000-0000-0000000000a2'::uuid, null::uuid)$$,
  'earlier contact history of a deleted company is kept and stays on the contact page');
select is_empty($$select 1 from public.activities
    where entity_id in ('a0000000-0000-0000-0000-0000000000a2', 'd0000000-0000-0000-0000-0000000000d3')
    and action = 'updated'$$,
  'contact and deal set null by the company cascade are not logged');

-- Isolation: B sees only B's history and cannot write it.
select is_empty($$select 1 from public.activities where user_id <> '00000000-0000-0000-0000-00000000000b'$$,
  'B sees no history rows of other users');
select ok((select count(*) > 0 from public.activities), 'B sees own history rows');
select throws_ok($$insert into public.activities (entity_type, entity_id, action, summary)
    values ('company', gen_random_uuid(), 'created', 'fake')$$,
  '42501', null, 'B cannot insert history rows');
select throws_ok($$update public.activities set summary = 'changed'$$,
  '42501', null, 'B cannot change history rows');
select throws_ok($$delete from public.activities$$,
  '42501', null, 'B cannot delete history rows');
select throws_ok($$select public.log_activity()$$,
  '42501', null, 'log_activity cannot be called directly (no EXECUTE)');

reset role;
select results_eq($$select count(*) from public.activities where user_id = '00000000-0000-0000-0000-00000000000a'$$,
  array[1::bigint], 'A has exactly the one entry A created; nothing B did was written as A');
select is_empty($$select 1 from public.activities a
    left join public.companies co on co.id = a.company_id
    left join public.contacts ct on ct.id = a.contact_id
    where (co.id is not null and co.user_id <> a.user_id) or (ct.id is not null and ct.user_id <> a.user_id)$$,
  'no history row links to another user''s company or contact');

-- Deleting a whole user cascades everything; logging must not break it.
select lives_ok($$delete from auth.users where id = '00000000-0000-0000-0000-00000000000b'$$,
  'deleting a user with data and history works');
select is_empty($$select 1 from public.activities where user_id = '00000000-0000-0000-0000-00000000000b'$$,
  'deleted user leaves no history rows behind');

select * from finish();
rollback;
