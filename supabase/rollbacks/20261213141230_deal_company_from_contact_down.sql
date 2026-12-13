-- DOWN for supabase/migrations/20261213141230_deal_company_from_contact.sql.
-- The Supabase CLI does not run this automatically. No data is deleted: company ids already
-- filled in stay; new deals simply stop getting the contact's company.
drop trigger if exists deals_fill_company_from_contact on public.deals;
drop function if exists public.fill_deal_company_from_contact();
