-- FR-6a: when a deal has a contact with a company but no company of its own, take the
-- contact's company. Runs BEFORE INSERT/UPDATE, so RLS checks the final row.
-- DOWN: supabase/rollbacks/20261213141230_deal_company_from_contact_down.sql
--
-- Security: NOT security definer. The lookup runs with the caller's rights, so contacts RLS
-- hides other users' contacts and nothing of theirs can be copied in. The deals RLS policy
-- (FR-5a) then still rejects a foreign contact_id.
-- The join to companies skips a company that is being deleted (on delete set null), so the
-- trigger cannot put back a company id that no longer exists.
create function public.fill_deal_company_from_contact()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.company_id is null and new.contact_id is not null then
    select c.company_id into new.company_id
    from public.contacts c
    join public.companies co on co.id = c.company_id
    where c.id = new.contact_id;
  end if;
  return new;
end;
$$;

create trigger deals_fill_company_from_contact before insert or update on public.deals
  for each row execute function public.fill_deal_company_from_contact();
