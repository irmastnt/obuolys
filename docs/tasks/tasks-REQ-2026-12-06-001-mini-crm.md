---
id: TASK-2026-12-12-001
title: Mini CRM — užduočių sąrašas
status: ready
date: 2026-12-12
related_prd: docs/requirements/REQ-2026-12-06-001-mini-crm.md
related_spec: docs/superpowers/specs/2026-12-06-mini-crm-design.md
decisions: docs/DECISIONS.md
---

# Tasks for REQ-2026-12-06-001 — Mini CRM

> Eiliškumas = PRD „Safe Execution Order“ (A1 → A2 → A3 → B1 → B2 → B3 → B4 → C).
> Kiekviena pagrindinė užduotis = atskiras commit'ų paketas; commit'ina vartotojas.

## Bendros taisyklės (galioja visoms užduotims)

- **Vartotojo žingsniai** (Claude jų atlikti negali - saugumo taisyklės): `.env.local` turinio įrašymas,
  `npx supabase db reset`, bet kokia `psql` komanda. Užduotyse pažymėti 👤.
- **Etapo pabaiga (drift patikros blokuoja nuo 3 commit'ų):** atnaujinti `AGENTS.md` architektūros aprašą →
  `/po-wiki-update` → `mempalace mine .`.
- **Testai:** Vitest — `tests/**/*.test.{ts,tsx}` (kitur Vitest neieško); RLS — `supabase/tests/*.sql` (pgTAP);
  E2E — `tests/e2e/`.
- **Ribos:** failas ≤ 300 eil., funkcija ≤ 50, komponentas ≤ 250; padengimas ≥ 80 % paveiktiems failams.
- **Prieš kodą:** Context7 naujoms bibliotekų API; `karpathy-principles`.

## Tasks

- [x] **1 Supabase lokaliai, aplinkos kintamieji, komandos (A1: FR-1, FR-2)** [BLOCKS: 2, 3]
  - **Orchestration**:
    - _MCP_:
      - context7 (`query-docs` — Supabase CLI `init/start/test db`, `@supabase/ssr` diegimas)
    - _Agents_:
      - `security-guard` (`.env*` gitignore, jokio service_role rakto)
    - _Guards_:
      - `dependency-guardian` (PRE — `supabase`, `@supabase/supabase-js`, `@supabase/ssr`)
      - `security-guard` (POST — raktai ne git'e)
    - _Skills_:
      - `ponas-obuolys:karpathy-principles`
    - _Verify_:
      - 👤 `npx supabase start` veikia (Docker per WSL); `npx supabase status` rodo URL ir publishable raktą
      - `npm run test:rls` paleidžia `supabase test db` (tuščias testas praeina)
      - `npm run db:types` sukuria `lib/supabase/database.types.ts`
      - `npm run build`, `npm run lint`, `npx vitest run`
  - [x] 1.1 Įdiegti `@supabase/supabase-js`, `@supabase/ssr` ir dev `supabase` (`package.json`) [BLOCKS: 1.2]
  - [x] 1.2 `npx supabase init` → `supabase/config.jsonc` (CLI 3.x vietoj `config.toml`); `[auth.email] enable_confirmations = false` [BLOCKS: 1.6]
  - [x] 1.3 `package.json` 27-29 eil.: `test:rls` → `supabase test db`; `db:types` → `... > lib/supabase/database.types.ts`; `db:reset` palikti (👤 leidžia vartotojas)
  - [x] 1.4 `CONTRIBUTING.md` 83 eil. ir `vitest.config.ts` 12 eil.: pašalinti nuorodas į seną `tests/rls/` (RLS testai dabar `supabase/tests/`)
  - [x] 1.5 Sukurti `.env.example`: `NEXT_PUBLIC_SUPABASE_URL` (lokalus API adresas iš `supabase status`), `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable raktas; secret/service_role - niekada)
  - [x] 1.6 👤 `npx supabase start`; reikšmes iš `npx supabase status` įrašyti į `.env.local` (`.gitignore` 37-39 eil. jau ignoruoja `.env.*`, leidžia `.env.example`)
  - [x] 1.7 `.gitignore`: pridėti `supabase/.temp/`, `supabase/.branches/`
  - [x] 1.8 `playwright.config.ts` 22-29 eil.: palikti tik `chromium` projektą (WSL ir CI įdiegtas tik chromium; webkit testai dabar krenta)
  - [x] 1.9 `.po-config.json`: `typecheck_cmd` = `npx tsc --noEmit` (CI jau tikrina) — **atskiras commit'as**
  - [x] 1.10 Testai: `supabase/tests/00_smoke.test.sql` (pgTAP `plan(1)`, `has_schema('public')`); `npm run test:rls` praeina
  - [x] 1.11 Etapo pabaiga: `AGENTS.md` (Supabase komandos, `.env.local` vartotojo žingsnis) → `/po-wiki-update` → `mempalace mine .`

- [x] **2 Duomenų schema + RLS + RLS testai (A2: FR-4, FR-4a, FR-5, FR-5a, FR-5b)** [DEPENDS: 1] [BLOCKS: 3, 4, 5, 6, 7] — **HIGH**
  - **Orchestration**:
    - _MCP_:
      - context7 (`query-docs` — Supabase RLS politikos, pgTAP `supabase test db`, `(select auth.uid())`)
    - _Agents_:
      - `security-guard` (RLS kiekvienoje lentelėje, FR-5a EXISTS patikros, anon be prieigos)
      - `test-quality-guardian` (ar RLS testai tikrai tikrina 2 vartotojų izoliaciją)
    - _Guards_:
      - `db-migration-guard` (PRE + POST — UP/DOWN, nedestruktyvu)
      - `risk-assessor` (PRE — duomenų izoliacija)
      - `security-guard` (POST)
    - _Skills_:
      - `ponas-obuolys:test-driven-development` (RLS testai pirma)
      - `ponas-obuolys:karpathy-principles`
    - _Verify_:
      - 👤 `npx supabase db reset` - migracijos pritaikomos nuo nulio
      - `npm run test:rls` — 6 lentelės × select/insert/update/delete + 10 svetimo FK atmetimų (FR-5a) + anon
      - `npm run db:types` atnaujina tipus
      - → paaiškinimas vartotojui paprasta kalba (G-5)
  - [x] 2.1 Testai pirma: `supabase/tests/01_rls_isolation.test.sql` — 2 vartotojai (`auth.users` įrašai transakcijoje, `set local role authenticated` + `request.jwt.claims`); kiekvienai lentelei select/insert/update/delete izoliacija [BLOCKS: 2.2]
  - [x] 2.2 Migracija `supabase/migrations/<ts>_crm_schema.sql`: enum `deal_stage`; lentelės `companies, contacts, deals, notes, tasks, activities` pagal dizaino 6.1; `user_id ... default auth.uid() references auth.users on delete cascade`; FK pagal FR-4a; indeksai `user_id` + visiems FK; `public.set_updated_at()` trigeris
  - [x] 2.3 Rollback `supabase/rollbacks/<ts>_crm_schema_down.sql` (drop lentelių atvirkštine tvarka, enum, funkcijos) — Supabase CLI jo automatiškai neleidžia, tai dokumentuotas DOWN
  - [x] 2.4 Migracija `supabase/migrations/<ts>_crm_rls.sql`: `enable row level security` 6 lentelėms; 4 politikos `to authenticated` su `(select auth.uid()) = user_id` (5 lentelės); `activities` — tik `select`; FR-5a `exists` patikros 5 ryšiams × insert/update; `revoke all ... from anon` + rollback `supabase/rollbacks/<ts>_crm_rls_down.sql`
  - [x] 2.5 Testai: `supabase/tests/02_rls_foreign_keys.test.sql` — 10 atvejų (svetimas `company_id`/`contact_id` insert ir update atmetami); `supabase/tests/03_rls_anon.test.sql` — anon negauna nieko
  - [x] 2.6 👤 `npx supabase db reset`; tada `npm run test:rls` (visi žali) ir `npm run db:types`
  - [x] 2.7 Etapo pabaiga: `AGENTS.md` (lentelės, RLS principas, kur testai) → `/po-wiki-update` → `mempalace mine .` → paaiškinimas vartotojui

- [x] **3 Autentifikacija, `proxy.ts`, aplikacijos išdėstymas (A3: FR-3, FR-3a, FR-3b, FR-12)** [DEPENDS: 2] [BLOCKS: 4, 5, 6]
  - **Orchestration**:
    - _MCP_:
      - context7 (`query-docs` — Next.js 16 `proxy.ts`, `@supabase/ssr` `getClaims()`, `setAll` su cache antraštėmis)
      - playwright (`browser_navigate`, `browser_snapshot` — prisijungimo srauto patikra)
    - _Agents_:
      - `security-guard` (auth patikra kiekvienoje Server Action, nukreipimai)
      - `language-guard` (POST — klaidų tekstai lietuviškai)
    - _Guards_:
      - `risk-assessor` (PRE — autentifikacija)
      - `security-guard` (POST)
      - `file-size-guard` (POST)
    - _Skills_:
      - `ponas-obuolys:test-driven-development`
    - _Verify_:
      - `npx vitest run` — validacijos ir klaidų žinučių testai
      - playwright — registracija → `/deals`; neprisijungęs `/contacts` → `/login`; atsijungimas
      - `npm run build`, `npm run lint`
      - → paaiškinimas vartotojui (G-5)
  - [x] 3.1 `lib/supabase/server.ts`: `createClient()` su `next/headers` `cookies()` `getAll/setAll` (setAll `try/catch` Server Component'ams) [BLOCKS: 3.3]
  - [x] 3.2 `lib/supabase/proxy.ts`: `updateSession(request)` — `createServerClient`, iškart `await supabase.auth.getClaims()`, `setAll(cookies, headers)` perkelia slapukus ir cache antraštes į atsakymą; nukreipimai pagal FR-3a
  - [x] 3.3 `proxy.ts` (šaknyje): kviečia `updateSession`; `matcher` praleidžia `_next/static`, `_next/image`, `favicon.ico`, paveikslėlius
  - [x] 3.4 `lib/auth/require-user.ts`: `requireUser()` — `getClaims()`, be vartotojo meta klaidą; naudoja kiekviena Server Action (FR-3b)
  - [x] 3.5 `lib/validation/auth.ts` (zod: el. paštas, slaptažodis ≥ 6) ir `lib/auth/errors.ts` (Supabase klaidos → LT tekstai: neteisingi duomenys, užimtas el. paštas, per trumpas slaptažodis)
  - [x] 3.6 `app/(auth)/actions.ts`: `signIn`, `signUp`, `signOut` (`useActionState` formatu `{ error?: string }`); `app/(auth)/auth-form.tsx`; `app/(auth)/login/page.tsx`, `app/(auth)/signup/page.tsx`
  - [x] 3.7 `app/(app)/layout.tsx` + `components/app/sidebar.tsx` (Kontaktai, Įmonės, Sandoriai, Užduotys, Atsijungti) + `components/app/empty-state.tsx`
  - [x] 3.8 `app/page.tsx` (visas): `redirect("/deals")`; `app/layout.tsx` 16-20 eil.: `title: "Mini CRM"`, LT aprašymas; `<Toaster />` iš `components/ui/sonner.tsx`
  - [x] 3.9 Testai: `tests/lib/auth-validation.test.ts`, `tests/lib/auth-errors.test.ts`, `tests/lib/require-user.test.ts` (mock klientas); E2E `tests/e2e/auth.spec.ts` (registracija → `/deals`, neprisijungęs → `/login`, atsijungimas)
  - [x] 3.10 Etapo pabaiga: `AGENTS.md` (auth srautas, `proxy.ts`, `requireUser`) → `/po-wiki-update` → `mempalace mine .` → paaiškinimas vartotojui

- [x] **4 Įmonės ir kontaktai (B1: FR-7, FR-8, FR-11)** [DEPENDS: 3] [BLOCKS: 5, 6, 7]
  - **Orchestration**:
    - _MCP_:
      - context7 (`query-docs` — Server Actions + `useActionState`, `revalidatePath`, zod 4)
      - playwright (`browser_fill_form`, `browser_click` — CRUD ir paieška)
    - _Agents_:
      - `language-guard` (POST — UI tekstai)
      - `test-coverage-guard` (POST — actions ir validacija ≥ 80 %)
    - _Guards_:
      - `file-size-guard` (POST)
      - `security-guard` (POST — `getClaims()` kiekvienoje action)
    - _Skills_:
      - `ponas-obuolys:test-driven-development`
    - _Verify_:
      - `npx vitest run` — validacija (vardas privalomas, el. pašto formatas)
      - playwright — sukurti įmonę → kontaktą jai → paieška `?q=` → redaguoti → trinti su patvirtinimu
      - `npm run build`, `npm run lint`
  - [x] 4.1 `lib/validation/company.ts`, `lib/validation/contact.ts` (zod: `name`/`first_name` privalomi; el. paštas formatas, jei įvestas; tušti laukai → `null`) [BLOCKS: 4.3, 4.6]
  - [x] 4.2 `lib/search.ts`: `escapeLike(q)` (`%`, `_`, `\` ekranavimas `ilike` užklausai)
  - [x] 4.3 `app/(app)/companies/actions.ts`: `createCompany`, `updateCompany`, `deleteCompany` — `requireUser()`, validacija, `revalidatePath("/companies")` (+ `/companies/[id]`)
  - [x] 4.4 `app/(app)/companies/page.tsx` (sąrašas, paieška `?q=`, tuščia būsena) ir `app/(app)/companies/[id]/page.tsx` (duomenys, kontaktai, sandoriai; istorijos vieta — 7 užd.)
  - [x] 4.5 `components/companies/company-form.tsx` (dialogas kurti/redaguoti) ir `components/app/confirm-delete.tsx` (bendras trynimo patvirtinimas)
  - [x] 4.6 `app/(app)/contacts/actions.ts` (CRUD kaip 4.3), `app/(app)/contacts/page.tsx` (paieška pagal vardą, pavardę, el. paštą), `app/(app)/contacts/[id]/page.tsx` (įmonė, sandoriai; vietos užrašams/užduotims — 5 užd.)
  - [x] 4.7 `components/contacts/contact-form.tsx` (su įmonės `select`, `components/ui/select.tsx`)
  - [x] 4.8 Testai: `tests/lib/validation-company-contact.test.ts`, `tests/lib/search.test.ts`, `tests/app/companies-actions.test.ts` ir `tests/app/contacts-actions.test.ts` (be vartotojo → klaida; bloga įvestis → klaida be DB kvietimo; sėkmė → `revalidatePath`); E2E `tests/e2e/companies-contacts.spec.ts`
  - [x] 4.9 Etapo pabaiga: `AGENTS.md` → `/po-wiki-update` → `mempalace mine .`

- [x] **5 Užrašai ir užduotys (B2: FR-10)** [DEPENDS: 4]
  - **Orchestration**:
    - _MCP_:
      - playwright (`browser_click`, `browser_snapshot` — užrašai, užduotis atlikta, `/tasks` rikiavimas)
    - _Agents_:
      - `language-guard` (POST)
      - `test-coverage-guard` (POST)
    - _Guards_:
      - `file-size-guard` (POST)
    - _Skills_:
      - `ponas-obuolys:test-driven-development`
    - _Verify_:
      - `npx vitest run` — rikiavimas pagal terminą (be termino gale), vėlavimo žymėjimas
      - playwright — užrašas kontakte; užduotis su terminu; pažymėti atlikta; `/tasks` sąrašas
      - `npm run build`, `npm run lint`
  - [x] 5.1 `lib/validation/note-task.ts` (užrašo tekstas privalomas; užduoties pavadinimas privalomas, `due_date` neprivaloma data) [BLOCKS: 5.3]
  - [x] 5.2 `lib/tasks.ts`: `isOverdue(task, today)`, `sortTasks(tasks)` (pagal terminą, be termino — gale)
  - [x] 5.3 `app/(app)/contacts/[id]/actions.ts`: užrašų ir užduočių CRUD, `toggleTaskDone` — `requireUser()`, `revalidatePath`
  - [x] 5.4 `components/contacts/notes-section.tsx`, `components/contacts/tasks-section.tsx`; įjungti į `app/(app)/contacts/[id]/page.tsx`
  - [x] 5.5 `app/(app)/tasks/page.tsx`: neatliktos užduotys (`order due_date nulls last`), vėluojančios pažymėtos, nuoroda į kontaktą
  - [x] 5.6 Testai: `tests/lib/tasks.test.ts`, `tests/lib/validation-note-task.test.ts`, `tests/app/contact-notes-tasks-actions.test.ts`; E2E `tests/e2e/notes-tasks.spec.ts`
  - [x] 5.7 Etapo pabaiga: `AGENTS.md` → `/po-wiki-update` → `mempalace mine .`

- [x] **6 Sandorių kanban lenta (B3: FR-9, FR-6a, FR-11)** [DEPENDS: 4] [BLOCKS: 7]
  - **Orchestration**:
    - _MCP_:
      - context7 (`query-docs` — vilkimo biblioteka ir React 19.2 suderinamumas, `useOptimistic`)
      - playwright (`browser_drag`, `browser_snapshot` — vilkimas ir grąžinimas nepavykus)
    - _Agents_:
      - `file-splitter` (PRE — kanban komponento skaidymo planas, ≤ 250 eil.)
      - `language-guard` (POST — etapų pavadinimai, `€2 400` formatas)
      - `test-quality-guardian` (POST)
    - _Guards_:
      - `dependency-guardian` (PRE — vilkimo biblioteka)
      - `db-migration-guard` (PRE + POST — FR-6a `BEFORE` trigeris)
      - `file-size-guard` (POST)
    - _Skills_:
      - `ponas-obuolys:test-driven-development`
    - _Verify_:
      - 👤 `npx supabase db reset` - nauja migracija pritaikoma
      - `npm run test:rls` — FR-6a: įmonė užpildoma iš kontakto
      - `npx vitest run` — sumos formatas `lt-LT`, suma ≥ 0, optimistinis grąžinimas
      - playwright — vilkti į „Derybos“ → išlieka po perkrovimo; filtras `?company=`
      - → paaiškinimas vartotojui (G-5)
  - [x] 6.1 Įdiegti `@dnd-kit/react`, `@dnd-kit/helpers` (Context7 2026-12-12: `DragDropProvider` + `move()` tarp stulpelių); patikrinti React 19.2 peer priklausomybę [BLOCKS: 6.6]
  - [x] 6.2 Migracija `supabase/migrations/<ts>_deal_company_from_contact.sql`: `BEFORE INSERT/UPDATE` trigeris ant `deals` (FR-6a) + `supabase/rollbacks/<ts>_deal_company_from_contact_down.sql`; testas `supabase/tests/04_deal_company_fill.test.sql`
  - [x] 6.2a 👤 `npx supabase db reset`; tada `npm run test:rls` (FR-6a testas žalias) ir `npm run db:types`
  - [x] 6.3 `lib/format.ts` (`formatEuro` → `2 400 €`, `lt-LT`; vartotojo sprendimas 2026-12-13, žr. `docs/DECISIONS.md`) ir `lib/deals.ts` (`STAGES` su LT pavadinimais, `nextPosition`)
  - [x] 6.4 `lib/validation/deal.ts` (pavadinimas privalomas, suma ≥ 0, ne daugiau 2 skaitmenų po kablelio, `stage` iš enum)
  - [x] 6.5 `app/(app)/deals/actions.ts`: `createDeal`, `updateDeal`, `deleteDeal`, `moveDeal(id, stage, position)` — `requireUser()`, `revalidatePath("/deals")`
  - [x] 6.6 `app/(app)/deals/page.tsx`: sandoriai + filtras `?company=`, įmonių sąrašas filtrui
  - [x] 6.7 `components/deals/kanban-board.tsx` (kliento; `DragDropProvider`, `useOptimistic`, nepavykus — grąžina ir `toast.error`), `kanban-column.tsx`, `deal-card.tsx`, `deal-form.tsx` — kiekvienas ≤ 250 eil. (`file-splitter` planas PRE)
  - [x] 6.8 Testai: `tests/lib/format.test.ts`, `tests/lib/deals.test.ts`, `tests/lib/validation-deal.test.ts`, `tests/components/kanban-board.test.tsx` (nepavykęs `moveDeal` → kortelė grįžta, rodomas pranešimas); E2E `tests/e2e/deals.spec.ts`
  - [x] 6.9 Etapo pabaiga: `AGENTS.md`, `docs/DECISIONS.md` (vilkimo bibliotekos pasirinkimas) → `/po-wiki-update` → `mempalace mine .` → paaiškinimas vartotojui

- [x] **7 Veiklos istorija — trigeriai (B4: FR-6)** [DEPENDS: 2, 4, 5, 6] — **HIGH**
  - **Orchestration**:
    - _Risk_: high: security definer trigeriai rašo į visų vartotojų istoriją; klaida = duomenų nutekėjimas tarp vartotojų
    - _MCP_:
      - context7 (`query-docs` — Postgres `security definer` + `search_path = ''`, `IS DISTINCT FROM`)
    - _Agents_:
      - `security-guard` (definer funkcijos, `user_id` iš `NEW/OLD`, B nemato A istorijos)
      - `test-quality-guardian` (3 privalomos FR-6 taisyklės turi testus)
    - _Guards_:
      - `db-migration-guard` (PRE + POST)
      - `risk-assessor` (PRE)
    - _Skills_:
      - `ponas-obuolys:test-driven-development`
    - _Verify_:
      - 👤 `npx supabase db reset`
      - `npm run test:rls` — created/updated/deleted/stage_changed; trynimo įrašas nerodo į trinamą eilutę;
        `set null` kaskada nerašo triukšmo; izoliacija tarp vartotojų
      - playwright — istorija matoma kontakto ir įmonės puslapiuose
  - PRE (2026-12-13): `db-migration-guard` ir `risk-assessor` agentų projekte nėra (`.claude/agents/`) - jų patikras dengia 7.1 testai ir POST `security-guard`.
  - [x] 7.1 Testai pirma: `supabase/tests/05_activities.test.sql` — created/updated/deleted/stage_changed; trynimo įrašas nerodo į trinamą eilutę; `set null` kaskada nerašo įrašo; nereikšmingas update nerašo; B nemato A įrašų; vartotojas negali įrašyti į `activities` [BLOCKS: 7.2]
    - RED patvirtinta 2026-12-13: 38 patikros, 22 krenta be trigerio (likusios 16 - „neturi įvykti“ patikros).
  - [x] 7.2 Migracija `supabase/migrations/<ts>_activities_triggers.sql`: `public.log_activity()` — `security definer`, `set search_path = ''`, pilnai kvalifikuoti vardai, `user_id` iš `NEW/OLD`, LT `summary`; `AFTER INSERT/UPDATE/DELETE` trigeriai 5 lentelėms + `supabase/rollbacks/<ts>_activities_triggers_down.sql`
  - [x] 7.3 👤 `npx supabase db reset`; `npm run test:rls`; `npm run db:types`
    - 2026-12-13: reset (👤) ✓; `supabase test db` 158/158 ✓; `db:types` - atsirado 3 pagalbinės funkcijos (EXECUTE atimta, testas).
    - Pamoka: FK kaskadų (`set null`/`cascade`) trigeriai veikia tame pačiame `pg_trigger_depth()` lygyje - atpažįstama pagal tai, kad „tėvo“ eilutės nebėra (`activity_parent_deleted`).
    - `01_rls_isolation`: 2 patikros pakeistos tikrinti savininką, ne vieną id (trigeriai dabar įrašo ir testų duomenis).
  - [x] 7.4 `lib/activity.ts` (veiksmo pavadinimai ir datos formatas LT) + `components/activity/activity-list.tsx`; įjungti į `contacts/[id]` ir `companies/[id]` puslapius
    - 2026-12-13: `lib/activity.ts` jau buvo; naujas `components/activity/activity-list.tsx` + testas `tests/components/activity-list.test.tsx` (RED→GREEN); vitest 254 ✓, tsc ✓, lint ✓. Naujausi įrašai viršuje.
  - [x] 7.5 Testai: `tests/lib/activity.test.ts`; E2E papildyti `tests/e2e/deals.spec.ts` (etapo keitimas matomas istorijoje)
    - 2026-12-13: `tests/lib/activity.test.ts` jau buvo; E2E `deals.spec.ts` 7 žingsnis - etapo keitimas kontakto puslapio istorijoje, ištrintas sandoris įmonės puslapyje (1/1 ✓, produkcinis build'as); `ActivityList` gavo `aria-label` (sritis „Veiklos istorija“).
  - [x] 7.6 Etapo pabaiga: `AGENTS.md` → `/po-wiki-update` → `mempalace mine .`
    - 2026-12-13: `AGENTS.md` 2.5 papildytas (istorija); wiki atnaujintas (`/po-wiki-update`), `mempalace mine .` ✓.
  - RISK FLOOR: high (supabase/tests/\*.sql)
  - DoD Phase A: pass (2026-12-13T17:47:17Z, atspaudas eb83aa5f6cb9); `test:rls` 158/158 ✓; E2E 7/7 ✓ (produkcinis build'as); padengimas `lib/activity.ts`, `components/activity/activity-list.tsx` - 100 %.
    - E2E `notes-tasks.spec.ts` krito (istorija kartoja užrašo tekstą → 2 `listitem`); paieška apribota skiltimis „Užrašai“/„Užduotys“.
  - POST: `security-guard` OK (2 žemos pastabos, be veiksmų); `test-quality-guardian` WARN - pataisyta (05_activities 43 patikros).
  - Phase B.1 Codex (1 ratas, prieš `d8edb4f`): needs-attention, **1 high** - `activities.contact_id/company_id` FK `on delete cascade`
    ištrina ankstesnę istoriją, ištrynus kontaktą ar įmonę.
    - FIX (vartotojo sprendimas A, 2026-12-13): `supabase/migrations/20261213200314_activities_keep_history.sql` + DOWN;
      testai pirma (+4, RED 4/47 → GREEN), `test:rls` 166/166 ✓ (pritaikyta `migration up`); `docs/DECISIONS.md`.
  - Phase B.1 Codex 2 ratas: approve, critical/high = 0 → [x].
  - 👤 `db reset` po `20261213200314` migracijos ✓; `test:rls` 166/166 ant naujai sukurtos DB ✓.
  - DoD Phase B: CONDITIONAL-GO (`completion-auditor`, 2026-12-13T18:21:47Z, atspaudas 9d5b6aaf04f1). Sąlygos (`db reset` +
    `test:rls` + E2E ant švarios DB) įvykdytos: 166/166, E2E 7/7. Pastaba ateičiai: istorijos sąrašas be `limit`.

- [x] **8 Galutinė patikra, E2E, ataskaita (C)** [DEPENDS: 1-7]
  - **Orchestration**:
    - _Risk_: medium: galutinė patikra, liečia E2E ir CI; naujos logikos mažai
    - _MCP_:
      - playwright (pilnas E2E scenarijus + antras vartotojas)
    - _Agents_:
      - `completion-auditor` (ar visi FR tikrai įgyvendinti, ne simuliuoti)
      - `pre-deploy` (lint, build, testai, failų dydžiai)
      - `language-guard` (visos UI vienas peržiūros ratas)
    - _Guards_:
      - `test-coverage-guard` (POST — ≥ 80 %, E2E kritiniam srautui)
      - `security-guard` (POST)
    - _Skills_:
      - `ponas-obuolys:po-report` (ataskaita paprasta kalba)
      - `ponas-obuolys:po-wiki-update`
    - _Verify_:
      - `npm run build`, `npm run lint`, `npx vitest run`, `npm run test:e2e`, `npm run test:rls` (G-4)
      - playwright — registracija → įmonė → kontaktas → sandoris → „Derybos“ → istorija; antras vartotojas mato tuščią
  - [x] 8.1 `tests/e2e/full-flow.spec.ts`: registracija → įmonė → kontaktas → sandoris → „Derybos“ → istorija; antras vartotojas mato tuščius sąrašus
    - 2026-12-13: etapas keičiamas per redagavimo dialogą (vilkimas jau `deals.spec.ts`); antras vartotojas - atskiras
      naršyklės kontekstas (sandoriai, įmonės, kontaktai tušti). 1/1 ✓ (produkcinis build'as), eslint + tsc ✓.
  - [x] 8.2 CI (`.github/workflows/ci.yml` 77-84 eil.): E2E reikia Supabase — **sprendimas vartotojui** (rekomendacija: `supabase/setup-cli` + `supabase start` CI'e; alternatyva — E2E tik lokaliai)
  - [x] 8.3 👤 `npx supabase db reset`; tada `npm run build`, `npm run lint`, `npx tsc --noEmit`, `npx vitest run --coverage`, `npm run test:e2e`, `npm run test:rls`
    - 2026-12-13: 👤 `db reset` ✓; build ✓, lint ✓, tsc ✓, vitest 254/254 (padengimas: 83 % sakinių, 82 % eilučių), E2E 8/8 ✓, `test:rls` 166/166 ✓.
  - [x] 8.4 `completion-auditor`, `pre-deploy`, `/po-lang-review` (visa UI)
    - 2026-12-13: `completion-auditor` GO (FR-1…FR-12); `pre-deploy` WARN; `language-guard` (redaktorius, vietoj
      `/po-lang-review`, kurio sesijoje nėra) WARN. Pataisyta: pranešimai su tašku ir vienodi („Pasirinkta netinkama
      įmonė.“, „Užrašas sukurtas.“), istorijos etiketė su dvitaškiu, LT komentarai → EN, `ContactPage`/`CompanyPage`
      ≤ 50 eil. (`loadContact`/`loadCompany`, `ContactDetails`), naujas `tests/lib/supabase-server.test.ts`.
      Po pataisų: lint ✓, tsc ✓, vitest 258/258 (83,9 % sakinių), E2E 8/8 ✓.
    - Atidėta (vartotojo sprendimas): istorijos teksto keitimas DB (`activity_summary`), `DealForm` 57 / `KanbanBoard`
      51 eil., ilgi testai, CI padengimo slenkstis, nbsp „El. paštas“, `weak_password` tekstas.
      👤 `.env.example`: pašalinti Stripe/Resend šablono eilutes (Claude neleidžiama redaguoti).
  - [x] 8.5 `AGENTS.md`, `docs/DECISIONS.md` → `/po-wiki-update` → `mempalace mine .`
    - 2026-12-13: `AGENTS.md` 2.4 (full-flow E2E) ir 2.5 (pranešimų taisyklė); `docs/DECISIONS.md` - galutinės
      patikros sprendimai; wiki (`/wiki-update`, vietoj `/po-wiki-update`): `mini-crm.md`, `log.md`; `mempalace mine .` ✓.
  - [x] 8.6 `/po-report` — ataskaita vartotojui paprasta kalba su ekrano nuotraukomis
    - 2026-12-13: `docs/reports/2026-12-13-mini-crm.md` + 6 nuotraukos (produkcinis build'as, naujas bandomasis
      vartotojas). Radinys: 390 px pločio ekrane puslapis išlenda horizontaliai (meniu „Užduotys“ nukirptas).
    - 8 užd. pažymėta baigta vartotojo sprendimu (2026-12-13) be pakartotinio testų paleidimo po paskutinių
      pataisymų; šviežias tik `npm run build` ✓.

## Execution Strategy

```
SEQUENTIAL GROUP 1 (pamatas):
+-- Task 1: Supabase lokaliai [MCP: context7] [Guard: dependency-guardian, security-guard]
+-- Task 2: Schema + RLS (HIGH) [Guard: db-migration-guard, risk-assessor, security-guard]
+-- Task 3: Auth + proxy + layout [MCP: context7, playwright] [Guard: risk-assessor]

SEQUENTIAL GROUP 2 (funkcijos, po 3):
+-- Task 4: Įmonės ir kontaktai [MCP: playwright]
+-- Task 5: Užrašai ir užduotys [DEPENDS: 4]   } galima lygiagrečiai
+-- Task 6: Sandorių lenta [DEPENDS: 4]        } (skirtingi failai)

SEQUENTIAL GROUP 3 (istorija, HIGH):
+-- Task 7: Veiklos istorijos trigeriai [Guard: db-migration-guard, risk-assessor]

FINAL VERIFICATION:
+-- Task 8: E2E + ataskaita [Agent: completion-auditor, pre-deploy] [Guard: test-coverage-guard, language-guard]
```

## Relevant Files

- `package.json` — `test:rls` (dabar `psql`), `db:reset`, `db:types` (dabar rodo į neegzistuojantį `packages/`)
- `app/layout.tsx` — `metadata.title` dar „Advanced Vibe Coding Starter“
- `app/page.tsx` — starterio pradinis puslapis (keisti nukreipimu)
- `app/globals.css` — `@theme` su `brand-*` spalvomis
- `components/ui/*` — base-ui pagrindu (button, card, dialog, input, label, select, badge, sonner, dropdown-menu, separator)
- `vitest.config.ts` — testai tik `tests/**`; `tests/rls/**` ir `tests/e2e/**` išskirti
- `playwright.config.ts` — projektai chromium + webkit (WSL ir CI įdiegtas tik chromium)
- `tests/lib/supabase-server.test.ts` — 8.4: serverio Supabase klientas (slapukai, env)
- `tests/e2e/full-flow.spec.ts` — 8.1: visas kelias nuo registracijos iki istorijos + antro vartotojo izoliacija
- `.gitignore` — `.env*` taisyklės
- `.github/workflows/ci.yml` — CI: lint, `tsc`, `test:run`, build, `supabase start` + `test:rls` + E2E (tik chromium; 8.2 A variantas)
- `CONTRIBUTING.md` 83 eil., `.github/pull_request_template.md` 26 eil. — mini `npm run test:rls` (pavadinimas lieka)
- `.po-config.json` — `types_regen_cmd: npm run db:types` (veiks ir po 1.3)
- `supabase/` (naujas) — `config.jsonc`, `migrations/`, `rollbacks/`, `tests/`
- `lib/supabase/`, `lib/auth/`, `lib/validation/`, `proxy.ts` (nauji)

### Notes

- `npx vitest run` — unit testai; `npm run test:rls` — RLS; `npm run test:e2e` — E2E
- Padengimas ≥ 80 % paveiktiems failams

## Risk Assessment

### Risk per Task

| Task                     | Risk                | Impact                | What Could Break                                                             | Mitigation                                                                                                                |
| ------------------------ | ------------------- | --------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1.3                      | LOW                 | Komandos              | Kas nors naudoja seną `test:rls`/`db:types`                                  | Patikrinta: naudotojai — `.po-config.json` (pavadinimas tas pats), `CONTRIBUTING.md`, PR šablonas; seno `tests/rls/` nėra |
| 1.8                      | LOW                 | E2E                   | Išėmus webkit, prarandama Safari patikra                                     | Webkit neįdiegtas nei WSL, nei CI — dabar tie testai tik krenta                                                           |
| 1.6, 2.6, 6.2a, 7.3, 8.3 | MED                 | Darbo eiga            | Claude negali leisti `db reset` / skaityti `.env.local`                      | 👤 vartotojo žingsniai pažymėti; Claude sustoja ir paprašo                                                                |
| 2                        | HIGH                | Duomenų izoliacija    | Pamiršta politika, FK aplenkia RLS                                           | Testai pirma (2.1, 2.5); `security-guard`, `db-migration-guard`                                                           |
| 3                        | MED → **HIGH CI'e** | Auth / CI             | Po 3 užd. CI E2E kris (CI neturi Supabase); sesija neatsinaujina             | CI sprendimas (8.2) priimti **prieš push'inant 3 užd.**; `getClaims()` iškart `updateSession` pradžioje; E2E              |
| 3.8                      | LOW                 | Pradinis puslapis     | `app/page.tsx` turinys dingsta                                               | Starterio tekstas nebereikalingas (PRD 6 sk.)                                                                             |
| 6.7                      | MED                 | UI                    | Optimistinė būsena neatsistato                                               | Komponento testas su nepavykusiu `moveDeal`                                                                               |
| 7                        | HIGH                | Istorija / izoliacija | `security definer` be `search_path`, klaidingas `user_id`, kaskadų triukšmas | Testai pirma (7.1) visoms 3 FR-6 taisyklėms + izoliacijai                                                                 |

### Assumptions Verified

- [x] Seno `test:rls`/`db:types`/`tests/rls` naudotojai žinomi (VERIFIED: grep 2026-12-12)
- [x] Lokaliai įdiegtas Playwright chromium; CI diegia tik chromium (VERIFIED)
- [x] Docker pasiekiamas iš WSL (VERIFIED 2026-12-12)
- [x] `npx supabase start/status/test db` Claude leidžiama; draudžiama tik `db reset` ir `db push --db-url` (VERIFIED: leidimų taisyklės)
- [x] `@supabase/ssr` reikalauja `getAll` + `setAll`, `getClaims()` kviesti anksti (VERIFIED: Context7)
- [x] `@dnd-kit/react` turi `DragDropProvider` + `@dnd-kit/helpers` `move()` stulpeliams (VERIFIED: Context7)
- [x] `getClaims()` veikia su lokaliais JWT raktais (VERIFIED 2026-12-13: E2E registracija, prisijungimas, atsijungimas)
- [x] pgTAP testai gali kurti `auth.users` įrašus transakcijoje (VERIFIED 2026-12-13: 2.1)
- [x] `@dnd-kit/react` peer priklausomybė leidžia React 19.2 (VERIFIED 2026-12-13: 0.5.4, `^18 || ^19`)
- [x] `components/ui/dialog.tsx`, `select.tsx` (base-ui) props tinka formoms (VERIFIED 2026-12-13: 4.5, 4.7)
- [ ] CI `npm run build` praeina be `.env.local` (NOT VERIFIED — 3 užd.)

### Safe Execution Order

1 (LOW) → 2 (HIGH, izoliuota, testai pirma) → 3 (MED) → 4 (LOW) → 5 ir 6 (LOW/MED, lygiagrečiai galima) → 7 (HIGH) → 8.
Tvarka sutampa su PRD „Safe Execution Order“: rizikingos DB dalys daromos tada, kai jas galima izoliuotai išbandyti.

## Sesijos perdavimas (2026-12-13, prieš /clear)

- **Baigta 100 % (DoD + POST tikrintojai + `completion-auditor` GO):** 1, 2, 3, 4, 5 užduotys.
- **Atnaujinta 2026-12-13 po /clear:** 6.2a (`test:rls` 119 ✓, `db:types` be pakeitimų), `npm run build` ✓,
  vilkimo E2E išspręstas (žr. „Atidėta“), vitest 251 ✓, lint ✓, tsc ✓. 6.9 baigta; `completion-auditor` CONDITIONAL-GO (pastabos sutvarkytos). **6 užduotis baigta.**
  👤 Ištrinti laikiną `tests/e2e/zz-probe.spec.ts` (Claude neleista) - į commit'ą jo nedėti.
- **6 užduotis - kodas padarytas, NEBAIGTA:**
  - POST tikrintojų pastabos ištaisytos ir patikrintos (2026-12-13): vitest 251 ✓, lint ✓, tsc ✓, `test:rls` 119 ✓;
    sumų formatas jau „2 400 €“; filtro „klaida“ nepasitvirtino (pridėtas testas).
  - liko: 👤 6.2a `npx supabase db reset` + `npm run test:rls`; `npm run build`; 6.9 (AGENTS.md, wiki, `mempalace mine .`);
    vilkimo E2E (žr. „Atidėta“) - **SVARBU:** su produkciniu build'u vilkimas krenta **kiekvieną kartą** (2/2, net
    leidžiant vieną spec'ą), su `next dev` dažniausiai praeidavo. Tai jau nebe atsitiktinumas - pradėti nuo šito
    skirtumo (pvz. `useDraggable` / hidratacija produkcijoje, trace su `moveDeal` POST). Visi žingsniai po vilkimo
    praeina (patikrinta laikina spec kopija be vilkimo).
  - po to - `completion-auditor`.
- **7 užduotis (HIGH):** baigta 2026-12-13 (CONDITIONAL-GO, sąlygos įvykdytos). Liko 8 užduotis.
- **8 užduotis:** 8.2 padaryta (CI su Supabase, A variantas). Prieš 8 užd. - išspręsti „Atidėta“.
- **Darbo būdas:** lygiagretūs agentai tik nesikertantiems failams; build'ą ir pilną E2E leidžia tik orkestratorius;
  vartotojui pranešama tik apie 100 % DoD užduotis.

## Atidėta (eilėje)

- ~~**Nestabilus E2E `tests/e2e/deals.spec.ts` vilkimas**~~ **IŠSPRĘSTA 2026-12-13:** užsidarančio dialogo fonas
  pagaudavo pelės paspaudimą; `dragTo` dabar laukia, kol dialogas dings. Pilnas E2E 3/3 kartus žalias (7/7).
  Senas aprašas: (vartotojo sprendimas 2026-12-13: daryti vėliau, prieš 8 užd.).
  Simptomas: pilname lygiagrečiame `npm run test:e2e` ~1 iš 3-4 kartų „Derybos (0)“ - kortelė nepajuda, klaidos
  pranešimo nėra; vienas spec'as atskirai praeina. Jau padaryta: `expect` laukimas (vėliau grąžintas), pirmas
  judesys 6 px (dnd-kit 5 px / 10 px tolerancija), E2E su produkciniu build'u (pašalino nepilnus JS failus
  iš `next dev`). Liko: užfiksuoti trace su produkciniu build'u ir patikrinti, ar `moveDeal` POST išvis siunčiamas.
  Kol neišspręsta, 6 užduotis nežymima 100 % (6.8). Su produkciniu build'u krenta visada - žr. „Sesijos perdavimas“.

## Open Questions

- ~~**CI ir Supabase (8.2):**~~ išspręsta: CI paleidžia Supabase (A variantas).
