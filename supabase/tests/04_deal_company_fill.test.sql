-- FR-6a: a deal's company_id is filled from its contact when the contact has a company and the
-- deal has none (BEFORE INSERT/UPDATE trigger on deals). The trigger must not become a way to
-- reach another user's data: it runs with the caller's rights, so RLS still applies.
begin;
select plan(17);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local');
insert into public.companies (id, user_id, name) values
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'A company'),
  ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'B company'),
  ('10000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-00000000000b', 'B company 2');
insert into public.contacts (id, user_id, first_name, company_id) values
  ('20000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'A contact',
    '10000000-0000-0000-0000-00000000000a'),
  ('20000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'B contact',
    '10000000-0000-0000-0000-00000000000b'),
  ('20000000-0000-0000-0000-0000000000b0', '00000000-0000-0000-0000-00000000000b', 'B no company',
    null);
insert into public.deals (id, user_id, title, company_id) values
  ('30000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'B deal',
    '10000000-0000-0000-0000-0000000000b2');

-- The function exists, runs with the caller's rights and has a fixed, empty search_path.
select has_function('public', 'fill_deal_company_from_contact', 'fill function exists');
select is((select prosecdef from pg_proc where proname = 'fill_deal_company_from_contact'),
  false, 'fill function is not security definer');
select ok((select proconfig @> array['search_path=""'] from pg_proc
    where proname = 'fill_deal_company_from_contact'),
  'fill function has search_path = ''''');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';

-- INSERT
select results_eq($$insert into public.deals (title, contact_id)
    values ('d1', '20000000-0000-0000-0000-00000000000b') returning company_id$$,
  array['10000000-0000-0000-0000-00000000000b'::uuid],
  'insert: company is filled from the contact');
select results_eq($$insert into public.deals (title, contact_id, company_id)
    values ('d2', '20000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-0000000000b2')
    returning company_id$$,
  array['10000000-0000-0000-0000-0000000000b2'::uuid],
  'insert: a chosen company is kept');
select results_eq($$insert into public.deals (title, contact_id)
    values ('d3', '20000000-0000-0000-0000-0000000000b0') returning company_id$$,
  array[null::uuid],
  'insert: contact without a company leaves company empty');
select results_eq($$insert into public.deals (title, company_id)
    values ('d4', '10000000-0000-0000-0000-0000000000b2') returning company_id$$,
  array['10000000-0000-0000-0000-0000000000b2'::uuid],
  'insert: company without a contact is kept');

-- UPDATE
select results_eq($$update public.deals set contact_id = '20000000-0000-0000-0000-00000000000b',
    company_id = null where id = '30000000-0000-0000-0000-00000000000b' returning company_id$$,
  array['10000000-0000-0000-0000-00000000000b'::uuid],
  'update: company is filled when the deal gets a contact and no company');
select results_eq($$update public.deals set company_id = '10000000-0000-0000-0000-0000000000b2'
    where id = '30000000-0000-0000-0000-00000000000b' returning company_id$$,
  array['10000000-0000-0000-0000-0000000000b2'::uuid],
  'update: a chosen company is kept');
select results_eq($$update public.deals set contact_id = '20000000-0000-0000-0000-0000000000b0',
    company_id = null where id = '30000000-0000-0000-0000-00000000000b' returning company_id$$,
  array[null::uuid],
  'update: contact without a company leaves company empty');

-- Intended FR-6a behaviour: clearing the company while the contact has one refills it.
select results_eq($$update public.deals set company_id = null where title = 'd1'
    returning company_id$$,
  array['10000000-0000-0000-0000-00000000000b'::uuid],
  'update: clearing the company refills it from the contact');

-- A deal whose contact got a company later is filled by any update, even one touching only stage.
insert into public.deals (title, contact_id) values ('d5', '20000000-0000-0000-0000-0000000000b0');
update public.contacts set company_id = '10000000-0000-0000-0000-0000000000b2'
  where id = '20000000-0000-0000-0000-0000000000b0';
select results_eq($$update public.deals set stage = 'won' where title = 'd5' returning company_id$$,
  array['10000000-0000-0000-0000-0000000000b2'::uuid],
  'update: a stage-only change fills the company from the contact');

-- Security: A's contact cannot be used to pull A's company into B's deal.
select throws_ok($$insert into public.deals (title, contact_id)
    values ('x', '20000000-0000-0000-0000-00000000000a')$$,
  '42501', 'new row violates row-level security policy for table "deals"',
  'insert: A contact is still rejected (no A company pulled in)');
select throws_ok($$update public.deals set contact_id = '20000000-0000-0000-0000-00000000000a',
    company_id = null where id = '30000000-0000-0000-0000-00000000000b'$$,
  '42501', 'new row violates row-level security policy for table "deals"',
  'update: A contact is still rejected (no A company pulled in)');

-- Deleting a company used by both a contact and a deal still works (on delete set null must
-- not be undone by the trigger refilling the deleted company).
select lives_ok($$delete from public.companies where id = '10000000-0000-0000-0000-00000000000b'$$,
  'deleting a company linked to a contact and a deal works');
select results_eq($$select company_id from public.deals where title = 'd1'$$,
  array[null::uuid],
  'after deleting the company the deal has no company (not refilled)');

reset role;
select is_empty($$select 1 from public.deals d join public.companies co on co.id = d.company_id
    where d.user_id <> co.user_id$$,
  'no deal links to another user''s company');

select * from finish();
rollback;
