# AGENTS.md — Projekto Smegenys

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

Šis failas yra PIRMAS dalykas, kurį Claude Code skaito prieš kiekvieną užduotį.

---

## 1. Karpathy principai (visada aktyvūs)

LLM klaidų antidotas. Kiekvienas principas — privalomas.

### 1.1 Think Before Coding

- Prieš rašant kodą — deklaruok prielaidas. Jei nežinai, **klausk**.
- Dvi interpretacijos — pateik abi, nepasirink tyliai.
- Matai paprastesnį sprendimą — pasakyk. Ne bijok nesutikti.
- Nesupranti — sustok. Įvardink, kas neaišku. Klausk.

### 1.2 Simplicity First

- Minimalus kodas, sprendžiantis užduotį. Nieko spekuliacinio.
- Jokių "ateities lankstumo" abstrakcijų vienetiniam kodui.
- Jokio error handling'o neįmanomiems scenarijams.
- 200 eilutės, kai užtenka 50 — **perrašai**.

### 1.3 Surgical Changes

- Lieti tik tai, ko reikia. Esamo stiliaus nelaužyk.
- Nerefaktorink gretimo kodo "prabėgomis".
- Tavo pakeitimai sukūrė orfanų (nebenaudojami imports, vars) — pašalink TIK savuosius.
- Ne tavo mesas — palik ramybėje. Paminėk, bet netrink.

### 1.4 Goal-Driven Execution

Kiekviena užduotis — verifikuojamas tikslas:

- "Pridėk validaciją" → "Parašyk testus neteisingam įvedimui, tada juos praverčiam"
- "Pataisyk bug'ą" → "Parašyk testą, kuris reprodukuoja bug'ą, tada pravertį"
- "Refactor X" → "Testai pravertinti prieš ir po"

---

## 2. Projekto kontekstas

**Projekto tipas:** <!-- pvz., Next.js 15 + Supabase + Stripe -->
**Tech stack:** <!-- TypeScript, Tailwind, shadcn/ui, Playwright -->
**Production URL:** <!-- https://example.com -->
**Staging URL:** <!-- https://staging.example.com -->

### 2.1 Direktorijos

- `src/` — aplikacijos kodas
- `supabase/migrations/` — DB migracijos (niekada netrink be rollback!)
- `docs/requirements/` — REQ-\*.md failai (Pipeline fazė 1)
- `docs/tasks/` — TASK-\*.md failai (Pipeline fazė 2)
- `wiki/` — Memoriki generuojama žinių bazė (**neredaguok rankomis**)
- `raw/` — šaltiniai Memoriki'ui ingestuoti

### 2.2 Konvencijos

- **Komitai**: `feat|fix|chore|docs|refactor: <subject>` + DoD eilutė
- **Failų dydis**: ≤ 300 LOC/failas, ≤ 50 LOC/funkcija
- **Testai**: Vitest (unit) + Playwright (E2E), coverage ≥ 80% paveiktiems failams
- **Migracijos**: visada su `UP` + `DOWN` (rollback)

### 2.3 Supabase lokaliai (mini CRM)

- Konfigūracija: `supabase/config.jsonc` (CLI 3.x; ne `config.toml`). El. pašto patvirtinimas išjungtas.
- `npx supabase start` / `npx supabase status` - paleisti ir pažiūrėti adresus (Docker per WSL).
- `npm run test:rls` = `supabase test db` - pgTAP testai iš `supabase/tests/*.sql`.
- `npm run db:types` - tipai į `lib/supabase/database.types.ts`.
- DOWN skriptai: `supabase/rollbacks/` (CLI jų pats neleidžia).
- 👤 Tik vartotojas: `.env.local` turinys (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`),
  `npm run db:reset`, bet kokia `psql` komanda. Slapto (`service_role` / `sb_secret_`) rakto env failuose nėra.
- Lentelės (`public`): `companies`, `contacts`, `deals` (enum `deal_stage`), `notes`, `tasks`, `activities`.
  Kiekviena turi `user_id default auth.uid()`. RLS: politikos tik `to authenticated` su `(select auth.uid()) = user_id`;
  ryšiai į įmonę/kontaktą tikrinami `exists` (FR-5a); `activities` vartotojui - tik skaitymas; `anon` - jokių teisių.
  Nauja lentelė - visada `revoke all ... from anon`, RLS ir testas `supabase/tests/`.
- Naujos migracijos lokaliai: `npx supabase migration up` (nieko netrina); pilnas perkūrimas - 👤 `db reset`.
- Unit testų padengimas: `npx vitest run --coverage` (`@vitest/coverage-v8`). E2E - tik `chromium`.


### 2.4 Prisijungimas (auth)
- `proxy.ts` → `lib/supabase/proxy.ts` `updateSession()`: atnaujina sesiją (`getClaims()` iškart) ir nukreipia pagal
  `lib/auth/routes.ts` (viešos `/login`, `/signup`, `/forgot-password`; neprisijungęs → `/login`, prisijungęs iš
  jų → `/deals`; visada atviras `/auth/confirm`; `/reset-password` saugomas - į viešus NEDĖTI).
- Slaptažodžio atkūrimas: laiško šablonas `supabase/templates/recovery.html` (produkcijoje 👤 įklijuoti Supabase
  valdymo puslapyje); `/auth/confirm` → „Tęsti“ → `confirmRecovery` → `/reset-password` → `updatePassword`.
  E2E `tests/e2e/password-reset.spec.ts` laišką skaito iš Mailpit; CI (`-x mailpit`) jis praleidžiamas, lokaliai be Mailpit - krenta.
- `app/(app)/layout.tsx` papildomai tikrina vartotoją serveryje (apsauga, jei proxy praleistų).
- Serveryje tapatybė tik per `getClaims()`, niekada `getSession()`. Klientas - `lib/supabase/server.ts` `createClient()`.
- **Kiekvienas duomenų Server Action pirmiausia kviečia `requireUser()`** (`lib/auth/require-user.ts`, grąžina
  `{ supabase, userId }`). Išimtis - tik `signIn`/`signUp`/`signOut`/`requestPasswordReset`/`confirmRecovery`
  (vartotojas dar neprisijungęs).
- E2E: `npm run test:e2e` (Playwright ≥ 1.66; 1.59 neveikia Ubuntu 26.04). Testai kuria vartotojus vietinėje DB.
  Visada su produkciniu build'u; po dialogo išsaugojimo pelės veiksmus daryti tik kai dialogas dingo (`toBeHidden`).
  Pilnas scenarijus ir antro vartotojo izoliacija - `tests/e2e/full-flow.spec.ts` (`browser.newContext()`).

### 2.5 Bendri UI ir veiksmų šablonai (mini CRM)
- Server Action šablonas: `lib/action-state.ts` - `authenticate()` (apgaubia `requireUser()`), `ActionState`,
  `SAVE_FAILED`, `DELETE_FAILED`; update/delete su `.select("id")` → 0 eilučių = „nerasta“ (RLS paslėpė ar nėra).
- Formos dialogas `components/app/form-dialog.tsx` (`FormDialog`), trynimas `components/app/confirm-delete.tsx`
  (`ConfirmDelete`, `redirectTo` - tik fiksuoti keliai), laukai `form-field.tsx`, paieška `search-form.tsx`.
- Paieška per kelis stulpelius - tik `lib/search.ts` `ilikeAnyFilter()` (kabutės + `escapeLike`), niekada
  neįterpti vartotojo teksto į `.or()` tiesiogiai. `*` lieka pakaitos simboliu (PostgREST jo neekranuoja).
- Tuščios reikšmės UI rodomos žodžiu („Nenurodyta“, „Be įmonės“), ne brūkšniu.
- UI pranešimai (validacija, toast) - pilni sakiniai su tašku; naujas įrašas „sukurtas/sukurta“, ne „pridėtas“.
- „Šiandien“ skaičiuojama Lietuvos laiku: `lib/tasks.ts` `todayInVilnius()` (ne serverio UTC data).
- Sandorių lenta: `components/deals/kanban-board.tsx` (`@dnd-kit/react`, `useOptimistic`), grynoji logika
  `board-state.ts`; sumos tik per `lib/format.ts` `formatEuro()` („2 400 €“).
- Veiklos istorija (FR-6): rašo tik DB trigeriai `public.log_activity()` (`security definer`, migracija
  `supabase/migrations/20261213183150_activities_triggers.sql`); programa `activities` tik skaito
  (`components/activity/activity-list.tsx`). Kaskados atpažįstamos pagal dingusį „tėvą“, ne `pg_trigger_depth()`.
  Etapų LT pavadinimai SQL `deal_stage_label()` kartoja `lib/deals.ts` `STAGES` - keisti abu. Testai `05_activities`.

---

## 3. Memoriki wiki protokolas

Kai naudotojas prašo "atnaujink wiki" arba sesijos pabaigoje:

### 3.1 Šaltinių įkėlimas (`raw/*.md` → `wiki/`)

1. Skaitai naujus failus iš `raw/`
2. Suskaičiai entities (žmonės, kompanijos) → `wiki/entities/<name>.md`
3. Suskaičiai concepts (idėjos, frameworks) → `wiki/concepts/<concept>.md`
4. Sukuri šaltinio santrauką → `wiki/sources/<source-id>.md`
5. Atnaujini `wiki/index.md` ir `wiki/log.md`

### 3.2 Užklausos metu

1. Skaitai `wiki/index.md`, kad rastum relevant puslapius
2. Sintezuoji atsakymą su citations (`[[wiki/entities/alice.md]]`)
3. Jei rastas konfliktas tarp šaltinių — pažymi `wiki/synthesis/conflicts.md`

### 3.3 Sesijos pabaigoje

1. `mempalace mine .` — reindeksuoti naują turinį
2. `wiki/log.md` → pridedamas įrašas: kas buvo ingestuota, ką sužinojo

**Wiki frontmatter privalomas:**

```yaml
---
type: entity | concept | source | synthesis
created: 2026-04-25
updated: 2026-04-25
sources: [raw/paper-001.md]
---
```

---

## 4. Guard agentai (.claude/agents/)

Prieš commit — pre-commit hook iškviečia visus guardus. Jei bent vienas grąžina `BLOCKED` — commit sustabdomas.

| Agentas               | Trigger                                     |
| --------------------- | ------------------------------------------- |
| `db-migration-guard`  | Keičiasi `supabase/migrations/**`           |
| `payment-guard`       | Keičiasi `**/stripe/**` ar `**/checkout/**` |
| `risk-assessor`       | Kiekvienas PR (išduoda low/medium/high)     |
| `language-guard`      | `**/*.tsx`, `**/*.md` (LT/EN konvencijos)   |
| `file-size-guard`     | Bet koks `src/**/*`                         |
| `test-coverage-guard` | Kiekvienas PR su logic pakeitimais          |
| `security-guard`      | `.env*`, `supabase/**`, auth kodas          |

---

## 5. MCP serveriai (iš `.mcp.json`)

Kai užduotis liečia DB — naudok **Supabase** MCP. Kai mokėjimus — **Stripe**. Kai dokumentaciją — **Context7** (ne atmintį!). Naršyklės testai — **Playwright** arba **Chrome DevTools**. Deploy — **Vercel**. Atmintis tarp sesijų — **MemPalace**.

---

## 6. Verifikacija prieš commit'ą

Privalomai kiekvienam PR:

```bash
npm run build            # Next.js build
npm run lint             # ESLint + TypeScript
npm run test             # Vitest unit
npm run test:e2e         # Playwright E2E (kritiniam flow)
.claude/hooks/pre-commit.sh  # Guard agentų apklausa
```

Jei bet kuris žingsnis fail — grįžti atgal, taisai, kartoji.

---

## 7. Kada kreiptis į naudotoją

- Žr. 1.1 — jei yra dvi interpretacijos.
- Jei Guard Gap Analysis rodo "nė vienas guardas nesustabdytų klaidos šiame feature'e".
- Jei tektų pažeisti 1.3 (chirurginiai pakeitimai) — pvz., liesti 10+ failų, kurie nėra scope'e.
- Jei reikalavimas prieštarauja production duomenims (pvz., "pridėk kolonėlę, bet migracija bus destruktyvi").

---

**Šis failas = projekto konstitucija. Jei kyla konfliktas tarp šio failo ir ad-hoc prompt'o — šis failas pirmesnis.**

<!-- CWK:START -->

# CWK Workflow

This project uses [Claude Workflow Kit](https://github.com/irmastnt/cwk) for structured development.

## Available Commands

| Command                | Purpose                                                   |
| ---------------------- | --------------------------------------------------------- |
| `/create-prd`          | Generate PRD with risk assessment and orchestration hints |
| `/generate-tasks`      | Generate task list from PRD with orchestration blocks     |
| `/process-tasks`       | Implement tasks one sub-task at a time (max control)      |
| `/process-tasks-batch` | Batch implement entire main tasks (faster)                |
| `/status`              | View current task progress                                |

## Workflow

Always follow: **PRD → Tasks → Implementation → Verification**

Never skip steps. Every feature starts with `/create-prd`, not with code.

## Guards

Guards run automatically per orchestration blocks in task lists:

- `pre-deploy` — lint, build, tests before commit
- `db-guardian` — migration safety (PRE/POST)
- `payment-guardian` — revenue-critical path protection (PRE)
- `language-guard` — UI text language verification (POST)
- `file-splitter` — safe file splitting strategy (PRE)
- `risk-assessor` — critical path risk analysis (PRE)
- `dependency-guardian` — vulnerable/outdated dependency check (PRE)
- `test-quality-guardian` — test meaningfulness and coverage gaps (POST)

## MCP Servers

Configured in `settings.local.json` — use these tools in your workflow:

| Server                | Purpose                                             | When to use                                |
| --------------------- | --------------------------------------------------- | ------------------------------------------ |
| `sequential-thinking` | Complex analysis, debugging, architecture decisions | Multi-step reasoning, root cause analysis  |
| `context7`            | Library docs, framework patterns, API references    | Before using unfamiliar APIs or libraries  |
| `playwright`          | Browser E2E testing, visual validation, screenshots | UI testing, form flows, visual regression  |
| `supabase`            | DB tables, migrations, SQL, edge functions          | Database operations (if Supabase detected) |
| `stripe`              | Products, prices, customers, payment docs           | Payment integration (if Stripe detected)   |

Vercel MCP (if detected) requires manual setup: `claude mcp add --transport http vercel https://mcp.vercel.com`

## Hooks

Automatic quality checks configured in `settings.local.json`:

- **PreToolUse (Write|Edit)** — warns when a file exceeds the line limit, suggests running file-splitter agent
- **Stop** — reminds to run build/test/lint before ending a session with uncommitted changes

## Reference

See `docs/AI-TOOLKIT.md` for the full tool catalog (MCP servers, agents, guards, skills, orchestration patterns).

<!-- CWK:END -->
