-- FR-6: activity history. AFTER INSERT/UPDATE/DELETE triggers on the 5 CRM tables write to
-- public.activities. Tests: supabase/tests/05_activities.test.sql.
-- DOWN: supabase/rollbacks/20261213183150_activities_triggers_down.sql
--
-- Security: log_activity is security definer because users may only read activities (no insert
-- grant). It therefore takes user_id only from the changed row (NEW/OLD), never from the caller,
-- uses an empty search_path and fully qualified names, so a user cannot redirect it.

-- Lithuanian stage name. Must match lib/deals.ts STAGES.
create function public.deal_stage_label(stage text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case stage when 'new' then 'Naujas' when 'contacted' then 'Susisiekta'
    when 'negotiation' then 'Derybos' when 'won' then 'Laimėtas' when 'lost' then 'Pralaimėtas' end;
$$;

-- Short Lithuanian description of a row. old_stage is set only for a stage change.
create function public.activity_summary(table_name text, r jsonb, old_stage text default null)
returns text
language sql
immutable
set search_path = ''
as $$
  select case table_name
    when 'companies' then 'Įmonė „' || (r ->> 'name') || '“'
    when 'contacts' then 'Kontaktas „' || trim((r ->> 'first_name') || ' ' || coalesce(r ->> 'last_name', '')) || '“'
    when 'deals' then 'Sandoris „' || (r ->> 'title') || '“' || coalesce(': '
      || public.deal_stage_label(old_stage) || ' → ' || public.deal_stage_label(r ->> 'stage'), '')
    when 'notes' then 'Užrašas: ' || left(r ->> 'body', 60) || case when length(r ->> 'body') > 60 then '…' else '' end
    when 'tasks' then 'Užduotis „' || (r ->> 'title') || '“'
  end;
$$;

-- True when the row's owner, contact or company no longer exists: the change then comes from
-- that parent being deleted (cascade), not from the user editing this row.
create function public.activity_parent_deleted(o jsonb)
returns boolean
language sql
stable
set search_path = ''
as $$
  select not exists (select 1 from auth.users u where u.id = (o ->> 'user_id')::uuid)
    or (o ->> 'contact_id' is not null
      and not exists (select 1 from public.contacts c where c.id = (o ->> 'contact_id')::uuid))
    or (o ->> 'company_id' is not null
      and not exists (select 1 from public.companies c where c.id = (o ->> 'company_id')::uuid));
$$;

create function public.log_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  action text := case tg_op when 'INSERT' then 'created' when 'UPDATE' then 'updated' else 'deleted' end;
  old_stage text;
  contact uuid;
  company uuid;
begin
  -- Rule 2: a change caused by deleting a parent (FK cascade delete / set null) is not logged;
  -- the parent's own delete entry already says what happened.
  if tg_op <> 'INSERT' and public.activity_parent_deleted(to_jsonb(old)) then
    return null;
  end if;

  if tg_op = 'UPDATE' then
    -- Rule 2: ignore changes to updated_at and the kanban position only.
    if r - 'updated_at' - 'position' = to_jsonb(old) - 'updated_at' - 'position' then
      return null;
    end if;
    if tg_table_name = 'deals' and to_jsonb(old) ->> 'stage' <> r ->> 'stage' then
      action := 'stage_changed';
      old_stage := to_jsonb(old) ->> 'stage';
    end if;
  end if;

  -- Links for the contact and company pages. Rule 1: a delete entry never points at the row
  -- being deleted (that link would fail or cascade-delete the entry itself).
  contact := case tg_table_name when 'companies' then null when 'contacts' then (r ->> 'id')::uuid
    else (r ->> 'contact_id')::uuid end;
  company := case tg_table_name when 'companies' then (r ->> 'id')::uuid
    when 'contacts' then (r ->> 'company_id')::uuid when 'deals' then (r ->> 'company_id')::uuid end;
  if tg_op = 'DELETE' then
    if tg_table_name = 'contacts' then contact := null; end if;
    if tg_table_name = 'companies' then company := null; end if;
  end if;

  insert into public.activities (user_id, contact_id, company_id, entity_type, entity_id, action, summary)
  values (
    (r ->> 'user_id')::uuid, contact, company,
    case tg_table_name when 'companies' then 'company' when 'contacts' then 'contact'
      when 'deals' then 'deal' when 'notes' then 'note' else 'task' end,
    (r ->> 'id')::uuid, action, public.activity_summary(tg_table_name, r, old_stage)
  );
  return null;
end;
$$;

-- Nobody calls these directly; the triggers run them. Supabase grants EXECUTE to everyone by default.
revoke execute on function public.log_activity() from public, anon, authenticated;
revoke execute on function public.activity_summary(text, jsonb, text) from public, anon, authenticated;
revoke execute on function public.deal_stage_label(text) from public, anon, authenticated;
revoke execute on function public.activity_parent_deleted(jsonb) from public, anon, authenticated;

-- AFTER triggers (rule 3): the deal row already has the company filled by the FR-6a BEFORE trigger.
create trigger companies_log_activity after insert or update or delete on public.companies
  for each row execute function public.log_activity();
create trigger contacts_log_activity after insert or update or delete on public.contacts
  for each row execute function public.log_activity();
create trigger deals_log_activity after insert or update or delete on public.deals
  for each row execute function public.log_activity();
create trigger notes_log_activity after insert or update or delete on public.notes
  for each row execute function public.log_activity();
create trigger tasks_log_activity after insert or update or delete on public.tasks
  for each row execute function public.log_activity();
