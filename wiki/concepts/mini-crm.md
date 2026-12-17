---
type: concept
created: 2026-12-13
updated: 2026-12-16
sources:
  - app/(auth)/login/page.tsx
  - supabase/migrations/20261213183150_activities_triggers.sql
  - components/activity/activity-list.tsx
  - docs/requirements/REQ-2026-12-06-001-mini-crm.md
  - docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md
  - docs/superpowers/specs/2026-12-06-mini-crm-design.md
  - docs/reports/2026-12-13-mini-crm.md
---

# Mini CRM

Asmeninis CRM ant [[wiki/entities/obuolys-vibe]]: įmonės, kontaktai, sandorių kanban lenta, užrašai,
užduotys, veiklos istorija. Kiekvienas vartotojas mato tik savo duomenis (RLS). Eiga - pagal
[[wiki/concepts/pow-workflow]] (PRD → užduotys → įgyvendinimas su DoD).

## Būsena (2026-12-13)

- **A1 (1 užduotis):** vietinis Supabase, komandos, `supabase/tests/00_smoke.test.sql` - padaryta,
  lieka vartotojo `.env` žingsniai.
- **Iš anksto padaryta gryna logika** (be DB ir Next.js), su testais:
  - `lib/validation/` - `authSchema`, `companySchema`, `contactSchema`, `noteSchema`, `taskSchema`,
    `dealSchema`; bendri laukai `fields.ts` (tuščias laukas → `null`).
  - `lib/auth/errors.ts` - `authErrorMessage()` Supabase klaidas paverčia LT tekstais.
  - `lib/search.ts` - `escapeLike()` (`%`, `_`, `\`).
  - `lib/tasks.ts` - `isOverdue()`, `sortTasks()` (be termino - gale).
  - `lib/format.ts` - `formatEuro()` → `2 400 €` (nuo 2026-12-13, anksčiau `€2 400`); `lib/deals.ts` - `STAGES` (`new`, `contacted`,
    `negotiation`, `won`, `lost`), `nextPosition()`.
  - `lib/activity.ts` - `activityLabel()`, `formatActivityDate()` (visada `Europe/Vilnius`).

- **A2 (2 užduotis):** schema ir RLS - `supabase/migrations/20261213131224_crm_schema.sql`,
  `20261213131251_crm_rls.sql`, DOWN `supabase/rollbacks/`; 102 pgTAP testai (`supabase/tests/01-03`):
  2 vartotojų izoliacija, savo įrašų keitimas/trynimas, 10 svetimų ryšių atmetimų su teigiamais atitikmenimis, `anon`.

- **A3 (3 užduotis, baigta 2026-12-13):** prisijungimas. `proxy.ts` → `lib/supabase/proxy.ts` `updateSession()`
  (iškart `getClaims()`, slapukai ir cache antraštės perkeliami į atsakymą); kur nukreipti - `lib/auth/routes.ts`
  `authRedirectTarget()` (viešos tik `/login`, `/signup`; nukreipimai tik į fiksuotus kelius).
  `lib/supabase/server.ts` `createClient()`, `lib/auth/require-user.ts` `requireUser()` → `{ supabase, userId }`.
  Formos: `app/(auth)/actions.ts` (`signIn`, `signUp`, `signOut`), `auth-form.tsx`; išdėstymas `app/(app)/layout.tsx`
  + `components/app/sidebar.tsx`.
  _2026-12-16:_ prie viešų pridėtas `/forgot-password`, visada atviras `/auth/confirm`, saugomas `/reset-password`;
  `actions.ts` += `requestPasswordReset`, `confirmRecovery`, `updatePassword`; maketas rodo `NoticeToast` -
  žr. [[wiki/concepts/slaptazodzio-atkurimas]].

- **B1 (4 užduotis):** įmonės ir kontaktai - `app/(app)/companies/**`, `app/(app)/contacts/**` (sąrašai su `?q=`
  paieška, detalės, `notFound()` svetimam ar blogam id), bendri `components/app/` (`FormDialog`, `ConfirmDelete`,
  `deal-list`), `lib/action-state.ts`, `lib/search.ts` `ilikeAnyFilter()`. E2E `tests/e2e/companies-contacts.spec.ts`.
- **B2 (5 užduotis):** užrašai ir užduotys kontakto puslapyje - `app/(app)/contacts/[id]/actions.ts` (7 veiksmai,
  tarp jų `toggleTaskDone`), `components/contacts/{notes-section,tasks-section,task-done-toggle}.tsx`;
  `/tasks` - neatliktos užduotys pagal terminą, vėluojančios pažymėtos. E2E `tests/e2e/notes-tasks.spec.ts`.
- **B3 (6 užduotis, dalis):** `supabase/migrations/20261213141230_deal_company_from_contact.sql` - `BEFORE`
  trigeris užpildo `deals.company_id` iš kontakto (FR-6a), testas `supabase/tests/04_deal_company_fill.test.sql`.
  Veiksmai `app/(app)/deals/actions.ts`: `createDeal`, `updateDeal`, `deleteDeal`, `moveDeal` → `DealActionState`
  (`{ error?, ok? }`). Lenta `components/deals/kanban-board.tsx` (+ `kanban-column`, `deal-card`, `board-state.ts`
  su `BoardDeal` tipu): `useDraggable`/`useDroppable`, `useOptimistic`, nepavykus - kortelė grįžta ir `toast.error`.

- **B3 (6 užduotis, pabaiga):** `app/(app)/deals/page.tsx` (lenta, filtras `?company=` per
  `components/deals/company-filter.tsx` ir `lib/deals.ts` `companyFilter()`), `components/deals/deal-form.tsx`
  (kurti, redaguoti, ištrinti), `toBoardDeal()` `board-state.ts`. E2E `tests/e2e/deals.spec.ts` (vilkimas pele).
- **B4 (7 užduotis, vykdoma; 7.1-7.6 padaryta 2026-12-13, Codex radinys išspręstas):** veiklos istorija.
  `supabase/migrations/20261213183150_activities_triggers.sql`: `public.log_activity()` (`security definer`,
  `search_path = ''`, `user_id` iš `NEW/OLD`) + `AFTER INSERT/UPDATE/DELETE` trigeriai 5 lentelėms; pagalbinės
  `activity_summary()`, `deal_stage_label()`, `activity_parent_deleted()` (EXECUTE atimta iš `anon`/`authenticated`).
  Testai `supabase/tests/05_activities.test.sql` (39). Rodymas - `components/activity/activity-list.tsx`
  kontakto (`contact_id`) ir įmonės (`company_id`) puslapiuose, naujausi viršuje. E2E `deals.spec.ts` 7 žingsnis.
  Codex radinys (high) išspręstas: `20261213200314_activities_keep_history.sql` - `activities.contact_id` /
  `company_id` FK `on delete set null`, istorija išlieka ištrynus kontaktą ar įmonę (vartotojo sprendimas A,
  `docs/DECISIONS.md`). Ištrinto kontakto užrašų ir užduočių įrašai lieka DB be nuorodų (ekrane nematomi).
- Klaidų puslapis `app/(app)/error.tsx` - lietuviškas, su „Bandyti dar kartą“ (vietoj angliško Next numatytojo).
- **8 užduotis (galutinė patikra, 2026-12-13):** E2E `tests/e2e/full-flow.spec.ts` - registracija → įmonė →
  kontaktas → sandoris → „Derybos“ (per redagavimo dialogą) → istorija; antras vartotojas (`browser.newContext()`)
  mato tuščius sąrašus. Ant švarios DB: vitest 258, E2E 8/8, `test:rls` 166. `completion-auditor` GO (FR-1…FR-12).
  Po kalbos peržiūros: pranešimai su tašku, „sukurtas“ vietoj „pridėtas“, istorijos etiketė su dvitaškiu
  („Sukurta: …“). `ContactPage`/`CompanyPage` išskaidyti (`loadContact`/`loadCompany`, `ContactDetails`).
  8.6: ataskaita vartotojui `docs/reports/2026-12-13-mini-crm.md` su 6 nuotraukomis (`docs/reports/img/`).
  8 užduotis pažymėta baigta vartotojo sprendimu be pakartotinių testų po paskutinių pataisymų (šviežias tik build).
- **Žinomas atviras radinys (2026-12-13):** 390 px pločio ekrane visas puslapis išlenda horizontaliai -
  viršutinis meniu (`components/app/sidebar.tsx` mobiliame vaizde) netelpa, „Užduotys“ nukirpta.

## Svarbūs sprendimai kode

- `formatEuro`: lietuviškai `2 400 €` (vartotojo sprendimas 2026-12-13, keičia dizaino `€2 400`); tarpai -
  nelaužiami U+00A0; sveikos sumos be centų, kitos su 2 skaitmenimis.
- `formatActivityDate` fiksuoja `Europe/Vilnius`, kad serveris (UTC) ir naršyklė rodytų tą patį laiką.
- `isOverdue` lygina `YYYY-MM-DD` tekstą - nepriklauso nuo laiko juostos; `today` = `todayInVilnius()`.
- Užduoties „atlikta“ varnelė keičiasi iš karto (`useOptimistic`), nepavykus - grįžta ir rodomas pranešimas.
- `dealSchema` reikalauja kontakto, įmonės arba abiejų. DB to netikrina: ištrynus kontaktą ir įmonę
  (`on delete set null`) DB taisyklė blokuotų trynimą.
- `authenticated` teisės sumažintos iki select/insert/update/delete (be `TRUNCATE`, kuris apeina RLS).
- Registracija be sesijos (internete įjungtas el. pašto patvirtinimas) nukreipia į `/login?registered=1`, kur
  rodomas „Patvirtinimo laiškas išsiųstas…“ (`initialMessage` per `AuthForm`); `email_not_confirmed` turi LT tekstą
  (commit'as `a59f02a`, 2026-12-16). Lokaliai patvirtinimas išjungtas, todėl ten iškart įleidžia į `/deals`.
- Serveryje tapatybė tik per `getClaims()` (tikrina JWT parašą), niekada `getSession()`.
- `signIn`/`signUp`/`signOut` nekviečia `requireUser()` (vartotojo dar nėra / sesija gali būti pasibaigusi);
  visi duomenų veiksmai 4-7 užduotyse - privalo.
- base-ui `Button` numatytai `type="button"` - formos mygtukui būtina `type="submit"`; formos su `noValidate`,
  kad naršyklė nerodytų angliškų pranešimų.
- FR-6a trigeris nėra `security definer` - kontakto ieško vartotojo teisėmis, todėl svetimos įmonės „ištraukti“
  negalima. Išvalius sandorio įmonę, kai kontaktas turi įmonę, ji vėl užpildoma (tiesioginis FR-6a skaitymas).
- `?company=` reikšmė naudojama tik jei tai vartotojo įmonės id; kitaip rodomi visi sandoriai (be klaidos).
- Lentoje kortelė numetama stulpelio gale (`nextPosition()`); rikiavimas stulpelio viduje nedaromas,
  `@dnd-kit/helpers` `move()` kol kas nenaudojamas.
- Paieška per `.or()`: `ilikeAnyFilter()` reikšmę apgaubia kabutėmis (PostgREST), todėl kableliai, skliaustai ir
  taškai filtro nebeatkeičia; testuota ir E2E su `a,b)`. `*` lieka pakaitos simboliu.
- Istorijos eilutė = etiketė (`activityLabel()`) + „:“ + DB `activity_summary()` tekstas. Didžioji raidė po
  dvitaškio sąmoninga; perrašyti SQL tekstą atidėta (`docs/DECISIONS.md` 2026-12-13 galutinė patikra).
- Įmonės `website` rodomas kaip tekstas; prieš darant jį nuoroda - leisti tik `http(s)`.

- Istorija: rašoma tik kai pasikeitė kas nors be `updated_at` ir `position` (perstūmimas stulpelyje neįrašomas);
  pakeitus etapą - vienas `stage_changed` („Sandoris „X“: Naujas → Derybos“). Trynimo įrašas nerodo į trinamą
  eilutę: ištrinto kontakto įrašas lieka tik su įmone, ištrintos įmonės - be ryšių. Kaskados (tėvo nebėra)
  neįrašomos. Etapų LT pavadinimai SQL'e kartoja `lib/deals.ts` `STAGES` - keičiant, keisti abu.

## Susiję

- [[wiki/concepts/zinomos-problemos]] - spąstai (Vitest, commit patikra).
- [[wiki/concepts/slaptazodzio-atkurimas]] - suplanuotas slaptažodžio atkūrimas (REQ-2026-12-16-001).
