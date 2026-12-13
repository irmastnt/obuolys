---
type: concept
created: 2026-12-13
updated: 2026-12-13
sources:
  - docs/requirements/REQ-2026-12-06-001-mini-crm.md
  - docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md
  - docs/superpowers/specs/2026-12-06-mini-crm-design.md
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
  - `lib/format.ts` - `formatEuro()` → `€2 400`; `lib/deals.ts` - `STAGES` (`new`, `contacted`,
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

- **B3 (6 užduotis, dalis):** `supabase/migrations/20261213141230_deal_company_from_contact.sql` - `BEFORE`
  trigeris užpildo `deals.company_id` iš kontakto (FR-6a), testas `supabase/tests/04_deal_company_fill.test.sql`.
  Veiksmai `app/(app)/deals/actions.ts`: `createDeal`, `updateDeal`, `deleteDeal`, `moveDeal` → `DealActionState`
  (`{ error?, ok? }`). Lenta `components/deals/kanban-board.tsx` (+ `kanban-column`, `deal-card`, `board-state.ts`
  su `BoardDeal` tipu): `useDraggable`/`useDroppable`, `useOptimistic`, nepavykus - kortelė grįžta ir `toast.error`.

## Svarbūs sprendimai kode

- `formatEuro`: `€` prieš skaičių (dizainas), tūkstančių skirtukas - nelaužiamas tarpas U+00A0;
  sveikos sumos be centų.
- `formatActivityDate` fiksuoja `Europe/Vilnius`, kad serveris (UTC) ir naršyklė rodytų tą patį laiką.
- `isOverdue` lygina `YYYY-MM-DD` tekstą - nepriklauso nuo laiko juostos; `today` paduoda kviečiantysis.
- `dealSchema` reikalauja kontakto, įmonės arba abiejų. DB to netikrina: ištrynus kontaktą ir įmonę
  (`on delete set null`) DB taisyklė blokuotų trynimą.
- `authenticated` teisės sumažintos iki select/insert/update/delete (be `TRUNCATE`, kuris apeina RLS).
- Serveryje tapatybė tik per `getClaims()` (tikrina JWT parašą), niekada `getSession()`.
- `signIn`/`signUp`/`signOut` nekviečia `requireUser()` (vartotojo dar nėra / sesija gali būti pasibaigusi);
  visi duomenų veiksmai 4-7 užduotyse - privalo.
- base-ui `Button` numatytai `type="button"` - formos mygtukui būtina `type="submit"`; formos su `noValidate`,
  kad naršyklė nerodytų angliškų pranešimų.
- FR-6a trigeris nėra `security definer` - kontakto ieško vartotojo teisėmis, todėl svetimos įmonės „ištraukti“
  negalima. Išvalius sandorio įmonę, kai kontaktas turi įmonę, ji vėl užpildoma (tiesioginis FR-6a skaitymas).
- Lentoje kortelė numetama stulpelio gale (`nextPosition()`); rikiavimas stulpelio viduje nedaromas,
  `@dnd-kit/helpers` `move()` kol kas nenaudojamas.
- Paieška per `.or()` (4.6): `escapeLike` nepakanka - kableliai, skliaustai ir taškai `.or()` filtre turi
  specialią reikšmę; reikia papildomos apsaugos ir testo.

## Susiję

- [[wiki/concepts/zinomos-problemos]] - spąstai (Vitest, commit patikra).
