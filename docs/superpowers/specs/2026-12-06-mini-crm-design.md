---
title: Mini CRM (asmeninis) — design spec
date: 2026-12-06
status: approved
audience: mokymosi projektas, vienas kūrėjas
tech_stack: Next.js 16.2, React 19.2, Tailwind v4, Supabase (lokaliai per Docker)
---

# Mini CRM — design spec

## 1. Tikslas ir kodėl

Mokymosi projektas. Tikslas — ne parduoti produktą, o išmokti kurti B2B SaaS tipo
aplikaciją su šiuolaikiniu stack'u:

- Next.js 16 Server Actions (formos ir duomenų keitimas serveryje, `revalidatePath`);
- Tailwind v4 CSS-first konfigūracija (`@theme` faile `app/globals.css`);
- Supabase Auth + Row Level Security (RLS) — kiekvienas vartotojas mato tik savo duomenis;
- DB pakeitimai kaip migracijų failai, lokalus Supabase, kurį galima bet kada atkurti.

Sėkmė = veikianti aplikacija, kurią vartotojas pats suprato ir gali paaiškinti,
kaip RLS saugo duomenis.

## 2. Tikslai, ne-tikslai, anti-tikslai

**Tikslai (MVP funkcijos):**

1. Registracija ir prisijungimas el. paštu + slaptažodžiu; atsijungimas.
2. Įmonės ir kontaktai: sąrašas, kūrimas, redagavimas, trynimas; kontaktas gali
   priklausyti vienai įmonei (neprivaloma).
3. Sandoriai: kanban lenta su fiksuotais etapais
   *Naujas → Susisiekta → Derybos → Laimėtas / Pralaimėtas*; sandoris turi pavadinimą,
   sumą (EUR), etapą, susietą kontaktą ir/ar įmonę. Etapą keičiama vilkimu.
4. Užrašai ir užduotys prie kontakto; užduotis turi terminą ir būseną (atlikta / ne).
   Atskiras „Užduotys“ puslapis su visomis neatliktomis užduotimis, pagal terminą.
5. Veiklos istorija kontakto puslapyje: kas ir kada sukurta / pakeista
   (kontaktas, jo užrašai, užduotys, susiję sandoriai, etapo pakeitimai).
6. Paieška ir filtrai: kontaktų ir įmonių sąrašuose paieška pagal vardą / pavadinimą /
   el. paštą; sandorių lentoje filtras pagal įmonę.

**Ne-tikslai:** komandos ir darbo erdvės, rolės, kvietimai, mokėjimai / planai,
CSV importas / eksportas, el. pašto ar kalendoriaus sinchronizacija, AI funkcijos,
vartotojo kuriami etapai ar laukai, deploy į debesį (galimas vėliau kaip atskiras žingsnis).

**Anti-tikslai (nesėkmė, net jei „veikia“):**

- Vienas vartotojas gali pamatyti ar pakeisti kito duomenis (bet kokiu keliu — UI, API, tiesioginė užklausa su publishable raktu).
- Saugumas laikosi tik ant aplikacijos kodo, o ne ant RLS.
- Kodas per sudėtingas, kad besimokantis jį suprastų: jokių abstrakcijų „ateičiai“.

## 3. Apribojimai

- Esamas repo: Next.js ~16.2, React ~19.2, Tailwind 4, shadcn + `@base-ui/react`
  komponentai `components/ui/`, Vitest + Playwright jau sukonfigūruoti.
- Projekto taisyklės (`CLAUDE.md`): failai ≤ 300 eilučių, funkcijos ≤ 50;
  migracijos su UP ir DOWN (rollback); testai Vitest + Playwright, coverage ≥ 80 %
  paveiktiems failams; komitai `feat|fix|chore|docs|refactor: ...`.
- Vartotojui matomas tekstas — lietuvių kalba; kodas, kintamieji, DB pavadinimai — anglų.
- Lokali aplinka: Windows, Docker yra (29.x), Supabase CLI dar neįdiegtas.
- `package.json` jau turi `db:reset`, `db:types` ir `test:rls` komandas — jas naudoti / pataisyti, o ne kurti naujas.

## 4. Svarstyti būdai (approaches)

**Apimtis:** svarstyti trys lygiai — (A) asmeninis CRM, (B) komandos darbo erdvė su rolėmis,
(C) B + mokami planai per Stripe. **Pasirinkta A**: paprasčiausias, leidžia susikoncentruoti į
pagrindus; B ir C — galimi vėlesni mokymosi žingsniai.

**DB vieta:** svarstyti (1) lokalus Supabase per Docker, (2) Supabase debesyje (free tier),
(3) lokaliai, vėliau ir debesyje. **Pasirinkta 1**: galima drąsiai laužyti ir atkurti
(`supabase db reset`), pakeitimai lieka migracijų failuose, atitinka projekto taisykles.
Debesis — paliktas vėlesniam žingsniui (3).

## 5. Vartotojo priimti sprendimai

- Apimtis A (vienas vartotojas, be komandų).
- CSV nedaromas.
- DB — lokalus Supabase per Docker.
- Kodą rašo Claude pagal šį dizainą ir oficialią dokumentaciją (Context7); vartotojas stebi ir klausia.
  Po svarbių dalių (prisijungimas, RLS, sandorių lenta) — trumpas paaiškinimas paprasta kalba.
- Darbo eiga — projekto workflow: šis dizainas → `/create-prd` → `/generate-tasks` → užduočių vykdymas
  su guard agentais ir patikromis (`CLAUDE.md`). Dizainas yra PRD įvestis, ne jo pakaitalas.

## 6. Architektūra (kūrėjo pasiūlymai — galima koreguoti)

### 6.1 Duomenų modelis

Visos lentelės `public` schemoje, kiekviena turi `id uuid pk`, `user_id uuid not null
default auth.uid() references auth.users on delete cascade`, `created_at`, `updated_at`.

| Lentelė | Pagrindiniai laukai |
|---|---|
| `companies` | `name` (privalomas), `website`, `notes` |
| `contacts` | `first_name` (privalomas), `last_name`, `email`, `phone`, `company_id → companies on delete set null` |
| `deals` | `title` (privalomas), `amount numeric(12,2)`, `stage deal_stage`, `contact_id`, `company_id`, `position` (rikiavimui stulpelyje) |
| `notes` | `contact_id` (privalomas, `on delete cascade`), `body` |
| `tasks` | `contact_id` (privalomas, `on delete cascade`), `title`, `due_date date`, `done boolean` |
| `activities` | `contact_id` (gali būti tuščias), `company_id` (gali būti tuščias), `entity_type`, `entity_id`, `action` (`created` / `updated` / `deleted` / `stage_changed`), `summary text` |

Sandorio ryšiai (kūrėjo sprendimas): sandoris turi kontaktą, įmonę arba abu. Jei pasirinktas
kontaktas, turintis įmonę, o įmonė nenurodyta — `company_id` užpildomas automatiškai iš kontakto.
Įmonės filtras lentoje veikia pagal `deals.company_id`. Veiklos įrašas gauna sandorio kontaktą
ir įmonę; kontakto puslapis rodo įrašus su jo `contact_id`, įmonės puslapis — su jos `company_id`.
Ištrynus kontaktą ar įmonę, sandoris lieka (`on delete set null`).

`deal_stage` — Postgres enum: `new, contacted, negotiation, won, lost` (UI rodo lietuviškai).

### 6.2 Saugumas (RLS)

- RLS įjungta **visose** lentelėse.
- Kiekvienai lentelei keturios politikos (`select/insert/update/delete`) `to authenticated`
  su sąlyga `(select auth.uid()) = user_id` (su `select` — dėl greičio, kaip rekomenduoja Supabase).
- Susietų įrašų apsauga: `insert/update` politikos ar FK patikra užtikrina, kad
  `company_id` / `contact_id` priklausytų tam pačiam vartotojui (negalima „prisegti“ svetimo kontakto).
- `activities` — tik `select` vartotojui; įrašus kuria DB trigeriai (`security definer`, `set search_path = ''`).
- Jokio service / secret rakto aplikacijos kode. Klientas naudoja `sb_publishable_...` raktą.
- RLS testai — SQL failai `tests/rls/` (paleidžiami `npm run test:rls`): du vartotojai,
  patikrinama, kad A nemato / negali keisti B duomenų kiekvienoje lentelėje.

### 6.3 Next.js sluoksnis

- `@supabase/ssr` serverio ir naršyklės klientai `lib/supabase/`.
- `proxy.ts` (Next 16 pavadinimas vietoj middleware) — atnaujina sesiją ir nukreipia
  neprisijungusį vartotoją į `/login`. Tapatybė serveryje — `supabase.auth.getClaims()`. Lokaliai el. pašto patvirtinimas išjungtas.
- Duomenų skaitymas — Server Components. Visi keitimai — Server Actions su validacija
  (Zod arba paprastos patikros) ir `revalidatePath` po pakeitimo. `updateTag` / Cache Components (`cacheComponents`)
**nenaudojami** (kūrėjo sprendimas): jie veikia tik su talpykloje laikomais duomenimis, o čia kiekvienas
puslapis priklauso nuo prisijungusio vartotojo slapuko — tai pridėtų sudėtingumo be naudos.
Galima vėlesnė atskira pamoka.
- Kanban vilkimas — kliento komponentas, kuris iškviečia Server Action etapui pakeisti;
  optimistinis atnaujinimas (`useOptimistic`). Vilkimo biblioteka — kūrėjo pasirinkimas
  (pvz. dnd-kit), patikrinti per Context7.
- Paieška — URL parametras `?q=`, filtruojama serveryje (`ilike`).
- Puslapiai: `/login`, `/signup`, `/contacts`, `/contacts/[id]`, `/companies`,
  `/companies/[id]`, `/deals`, `/tasks`. Šoninis meniu kaip mockup'e.

```
┌──────────┬──────────────────────────────────────────┐
│ Kontaktai│  Sandoriai                    [+ Naujas] │
│ Įmonės   │ ┌───────┬─────────┬───────┬───────┬───────┐ │
│ Sandoriai│ │Naujas │Susisiek.│Derybos│Laimėta│Pralaim│ │
│ Užduotys │ │ UAB Ąžuo│ Petras   │         │       │ │
│ [Atsijun]│ │ €2 400  │ €900     │         │       │ │
└──────────┴─────────────────────────────────────────┘
```

### 6.4 Testai

- Vitest: validacijos ir pagalbinės funkcijos, Server Actions logika.
- RLS SQL testai (6.2) — svarbiausi, nes saugumas yra pagrindinė pamoka.
- Playwright: registracija → kontakto sukūrimas → sandorio etapo pakeitimas;
  ir antras vartotojas nemato pirmojo duomenų.

## 7. Palikta kūrėjui

- Tikslūs komponentų ir failų pavadinimai, formų išdėstymas, tuščių būsenų tekstai.
- Ar `activities` pildyti trigeriais (rekomenduojama) ar Server Actions — jei trigeriai pasirodo per sudėtingi besimokančiam, galima Server Actions, bet tada paaiškinti kompromisą.
- Validacijos biblioteka.
- Lentoje rodomi visi 5 stulpeliai; laimėti / pralaimėti sandoriai lieka lentoje (kūrėjo sprendimas).
- `test:rls` ir `db:types` komandų pataisymas Windows aplinkai (nėra `psql`, kitokia kintamųjų sintaksė) — pvz. leisti testus per `supabase test db` arba `docker exec`.
- Supabase CLI įdiegimo būdas (`npm i -D supabase` rekomenduojama, kad būtų projekte).
