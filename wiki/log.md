---
type: log
created: 2026-04-25
updated: 2026-04-25
---

# Wiki · Operacijų žurnalas

Chronologinis įrašas, ką Memoriki / Claude Code atnaujino wiki'je.

## Formatas

```
## YYYY-MM-DD HH:MM - <ingest | query | lint | manual>

**Šaltinis:** raw/<file>.md (SHA: abc123...)
**Veiksmas:** <ką AI darė>
**Paveikti puslapiai:** <sąrašas>
**Naujos įžvalgos:** <viena eilutė>
```

## Žurnalas

## 2026-11-18 11:30 - manual

**Šaltinis:** sesijos darbas (be raw/ šaltinio)
**Veiksmas:** Sujungti ponas-obuolys ir CWK guard rinkiniai: git pre-commit gate'as - ponas-obuolys (lokalus secret skenas prieš AI, vienas AI kvietimas, timeout, anti-tamper); agentų promptai - ponas-obuolys bazė + Next.js/Supabase taisyklės iš CWK; `lang-reviewer` pašalintas (dubliavo `language-guard`).
**Paveikti puslapiai:** nėra (pakeista `.claude/`, `.po-config.json`, `CLAUDE.md`, `docs/AI-TOOLKIT.md`)
**Naujos įžvalgos:** Failo riba 300 LOC; wiki drift commit'ų nebeblokuoja, tik įspėja (`wiki_gate.block_commit_on_drift=false`); CWK Stop `prompt` hook'as pašalintas, nes įsiterpdavo į guard'o `claude --print` sesiją ir sugadindavo verdiktą. `language-guard` išjungtas commit gate'e vartotojo sprendimu (agento failas paliktas rankiniam `/po-lang-review`). Pašalintos nenaudojamos bibliotekos (`@dnd-kit/*`, `@tanstack/react-table`). `self-heal.yml`: pataisyta script injection spraga (šakos vardas per env), pridėtas saugumo įspėjimas. `.claude/settings.json`: grąžintos dingusios deny taisyklės, `.po-config.json` redagavimas prašo patvirtinimo.

## 2026-12-11 - atsilikimo atskaitos taškas (0f78f3e)

**Šaltinis:** POW įdiegimas (`po-bootstrap.sh baseline`).

**Veiksmas:** nuo šio commit'o skaičiuojamas wiki atsilikimas. Ankstesnė projekto istorija į jį neįeina.

---

## 2026-12-11 - manual

**Šaltinis:** commit'ai `122f481..acee923` (POW 4.2.0 iš `irmastnt/cwk`, `/po-adapt`)
**Veiksmas:** įskiepis perjungtas į `irmastnt/cwk`; tikrintojų aprašai perkelti į `.claude/po-guards/`; dokumentacija migruota į `AGENTS.md` (kanoninis) + `CLAUDE.md` adapterį; įjungtas automatinis formatavimas, wiki/docs drift blokavimas, `danger_guard`; `.claude/settings.local.json` išimtas iš git.
**Paveikti puslapiai:**
- [[wiki/entities/obuolys-vibe]] (naujas)
- [[wiki/concepts/pow-workflow]] (naujas)
- `wiki/index.md`

**Naujos įžvalgos:** cwk repo skriptai saugomi be vykdymo teisės (100644) - po plugin atnaujinimo „hook failed“, kol neištaisyta šaka `fix/executable-scripts`. Sena projekto `pre-commit.sh` kopija neieškojo `.claude/po-guards/` - pataisyta ir užfiksuota (`po-sync.sh pin`). `.po-config.json` keitimus commit'ink atskirai nuo kitų, nes patikra naudoja HEAD reikšmes.

## 2026-12-12 - manual

**Šaltinis:** Claude privati atmintis (4 projekto faktai), sprendimas laikyti projekto žinias git'e
**Veiksmas:** projekto spąstai perkelti iš privačios atminties į wiki; `CLAUDE.md` „Claude pastabos“ aprašo, kur ką saugoti; sprendimai sujungti į `docs/DECISIONS.md`.
**Paveikti puslapiai:**
- [[wiki/concepts/zinomos-problemos]] (naujas)
- `wiki/index.md`

**Naujos įžvalgos:** privati atmintis - tik apie vartotoją ir jo kompiuterį; visa, kas reikalinga kitiems dirbantiems su projektu, eina į git (`AGENTS.md`, `docs/DECISIONS.md`, `wiki/`).

## 2026-12-13 - task-batch

**Šaltinis:** `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md` 1 užduotis (A1) + iš anksto 3.5, 4.1, 4.2, 5.1, 5.2, 6.3, 6.4
**Veiksmas:** vietinis Supabase (CLI 3.6, `config.jsonc`), `test:rls` = `supabase test db`, `db:types` → `lib/supabase/database.types.ts`, Playwright tik `chromium`, `@vitest/coverage-v8`; gryna mini CRM logika `lib/` su testais (padengimas 97 %); `AGENTS.md` 2.3 skyrius.
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (naujas)
- [[wiki/entities/obuolys-vibe]] (stack atnaujintas)
- `wiki/index.md`

**Naujos įžvalgos:** Supabase CLI 3.x kuria `config.jsonc`, ne `config.toml` (jsonc laimi, jei yra abu). `npm run db:types` krenta, jei nėra `lib/supabase/` aplanko. `.env.example` ir `.env.local` Claude keisti/skaityti neleidžiama - tai vartotojo žingsniai. Wiki drift patikra blokuoja commit'ą nuo 3 ne-wiki commit'ų po paskutinio `wiki/log.md` įrašo.

## 2026-12-13 - task-batch

**Šaltinis:** `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md` 2 užduotis (A2), migracijos `20261213131224`, `20261213131251`
**Veiksmas:** 6 lentelės, enum `deal_stage`, RLS su FR-5a `exists` patikromis, DOWN skriptai, 102 pgTAP testai; `AGENTS.md` 2.3 papildytas.
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (A2 būsena, sprendimai)

**Naujos įžvalgos:** `npx supabase migration up` Claude leidžiama ir pritaiko naujas migracijas be `db reset`. RLS testuose vien „B negali“ patikrų neužtenka - be „B gali su savo įrašu“ testų politika `using (false)` praeitų nepastebėta (patikrinta mutacija). `TRUNCATE` apeina RLS - teisę reikia atimti.

## 2026-12-13 - task-batch

**Šaltinis:** `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md` 3 užduotis (A3, vykdoma) ir CI sprendimas (8.2 variantas A)
**Veiksmas:** prisijungimas, registracija, atsijungimas, `proxy.ts` nukreipimai, `requireUser()`, išdėstymas su šoniniu meniu; CI `e2e` darbas įjungtas su vietiniu Supabase (`test:rls` + Playwright).
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (A3 būsena, auth sprendimai)

**Naujos įžvalgos:** Playwright 1.59 neatsisiunčia naršyklės Ubuntu 26.04 (WSL) - `npm run test:e2e` krenta „Executable doesn't exist“; naujesnė versija naudoja jau esančią `chromium-1259`. `secret-scan` blokuoja URL su `vardas:slaptažodis@` net ir vietiniam `postgres:postgres` - tokių eilučių `.env.example` nelaikyti. Pirmas `npm run dev` po naujų maršrutų kartais grąžina 404 - padeda perkrovimas.

## 2026-12-13 - task-batch

**Šaltinis:** `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md` 3 užduotis baigta; 6 užduoties dalis (6.1, 6.2, 6.5, 6.7 lenta); migracija `20261213141230`
**Veiksmas:** 3 užduotis praėjo auditą (GO); Playwright atnaujintas iki 1.66; `@dnd-kit/react` 0.5.4; FR-6a trigeris su 14 SQL testų (iš viso 116); sandorių veiksmai ir kanban lenta su testais.
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (A3 baigta, B3 dalis, sprendimai)

**Naujos įžvalgos:** Vitest `--coverage.include` kelias su `(app)` skliaustais neveikia (skliaustai - šablono simboliai) - naudoti `app/**/deals/actions.ts`. Trigerio funkcijos neatsiranda `database.types.ts`. Kai du agentai dirba lygiagrečiai, `npm run build` leisti tik vienam (bendras `.next` aplankas).

## 2026-12-13 - task-batch

**Šaltinis:** `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md` 4 užduotis (B1: įmonės ir kontaktai)
**Veiksmas:** įmonių ir kontaktų CRUD, paieška, trynimas su patvirtinimu, bendri formos/trynimo komponentai; `AGENTS.md` 2.5 skyrius (šablonai).
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (B1, paieškos sprendimas)

**Naujos įžvalgos:** `escapeLike` vieno nepakanka `.or()` filtrui - reikia PostgREST kabučių (`ilikeAnyFilter`). base-ui `Dialog` turi angliškai pažymėtą „Close“ mygtuką - slepiamas, naudojamas „Atšaukti“. Next dev serveris pirmą kartą kompiliuoja kiekvieną puslapį - E2E kartais reikia ilgesnio laukimo.

## 2026-12-13 - task-batch

**Šaltinis:** `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md` 5 užduotis (B2: užrašai ir užduotys)
**Veiksmas:** užrašų ir užduočių CRUD kontakto puslapyje, `/tasks` sąrašas, `todayInVilnius()`; tuščių reikšmių brūkšniai pakeisti žodžiais.
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (B2)

**Naujos įžvalgos:** kartojant `--coverage.include` Vitest palieka tik paskutinį šabloną - naudoti vieną `{a,b,c}` šabloną. Du vienu metu veikiantys Next dev serveriai / build'ai gadina `.next` (ChunkLoadError) - E2E leisti vienam. E2E pagavo realią klaidą: varnelė keitėsi tik po serverio atsakymo.

## 2026-12-13 - task-batch

**Šaltinis:** `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md` 6 užduoties pabaiga (6.6, 6.7 forma, 6.8 E2E); `app/(app)/error.tsx`; `playwright.config.ts`
**Veiksmas:** sandorių puslapis su filtru ir forma; lietuviškas klaidos puslapis; E2E perjungti į produkcinį build'ą (`npm run build && npm run start`) ir lokaliai.
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (B3 pabaiga, klaidos puslapis)

**Naujos įžvalgos:** `next dev` projekte WSL'e ant `D:` disko lygiagrečių E2E metu kartais atiduoda nepilnus JS failus (trace: „Unexpected end of input“) - puslapis neatgyja, vilkimas ir nukreipimai „nepavyksta“ atsitiktinai. Ne programos klaida - todėl E2E visada su produkciniu build'u. dnd-kit pelės vilkimas prasideda po 200 ms arba 5 px, bet nutrūksta, jei pelė pasislenka > 10 px anksčiau nei suveikia laikmatis - E2E pirmas judesys 6 px.

## 2026-12-13 - manual

**Šaltinis:** sesijos santrauka prieš `/clear`; `docs/DECISIONS.md`, `wiki/concepts/zinomos-problemos.md`, užduočių sąrašo „Sesijos perdavimas“
**Veiksmas:** 1-5 užduotys baigtos; 6 užduotis taisoma; sprendimai (sumų formatas „2 400 €“, E2E produkciniu build'u) ir spąstai (WSL E2E, Playwright, dnd-kit, wiki-gate, secret-scan) užrašyti.
**Paveikti puslapiai:**
- [[wiki/concepts/zinomos-problemos]] (7 nauji spąstai)
- [[wiki/concepts/mini-crm]]

**Naujos įžvalgos:** kitai sesijai pradėti nuo užduočių sąrašo skyriaus „Sesijos perdavimas“.

## 2026-12-13 - task-batch

**Šaltinis:** 6 užduoties POST tikrintojų pataisymai; `lib/format.ts`
**Veiksmas:** sumos rodomos „2 400 €“; papildyti sandorių testai (SQL 17, veiksmų, puslapio); `aria-label` redagavimo mygtukams.
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (sumų formatas)

**Naujos įžvalgos:** su produkciniu build'u sandorių vilkimo E2E krenta nuolat (su `next dev` - tik kartais) - tai gera atspirtis tolesnei paieškai.

## 2026-12-13 - task-batch

**Šaltinis:** 6 užduoties pabaiga (6.2a, 6.9); `tests/e2e/deals.spec.ts`; `AGENTS.md`
**Veiksmas:** po `db reset` `test:rls` 119 ✓, build ✓; rasta ir pašalinta vilkimo E2E kritimo priežastis; AGENTS.md papildytas E2E ir sandorių lentos pastabomis.
**Paveikti puslapiai:**
- [[wiki/concepts/zinomos-problemos]] (naujas spąstas: užsidarančio dialogo fonas)

**Naujos įžvalgos:** vilkimas „nesuveikdavo“, nes paspaudimas tekdavo užsidarančio dialogo fonui - trace rodė, kad `moveDeal` POST išvis nesiunčiamas. Produkcinis build'as greitesnis, todėl klaida kartojosi visada. Po dialogo pelės veiksmus daryti tik po `toBeHidden()`.

## 2026-12-13 - task-batch

**Šaltinis:** 7 užduotis (7.1-7.4) `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md`; `supabase/migrations/20261213183150_activities_triggers.sql`, `supabase/tests/05_activities.test.sql`, `components/activity/activity-list.tsx`
**Veiksmas:** veiklos istorijos trigeriai (FR-6) su testais pirma; istorija kontakto ir įmonės puslapiuose; `01_rls_isolation` 2 patikros tikrina savininką, ne vieną id.
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (B4 būsena, istorijos taisyklės)
- [[wiki/concepts/zinomos-problemos]] (3 nauji spąstai: FK kaskada ir `pg_trigger_depth`, pgTAP collation, commit patikra mato tik diff'ą)

**Naujos įžvalgos:** FK kaskados trigeriai nėra „gilesni“ - `pg_trigger_depth()` jų neatskiria; patikimas požymis - tėvo eilutės nebėra. Testai pirma tai pagavo iš karto. `security definer` pagalbinės funkcijos `public` schemoje matosi `database.types.ts` - EXECUTE atimti ir testuoti.

## 2026-12-13 - task-batch

**Šaltinis:** 7 užduotis (7.5-7.6, DoD) - commit'ai `768ccfd`, `27470a9`; `README.md`; Codex adversarial review prieš `d8edb4f`
**Veiksmas:** E2E istorijai (`deals.spec.ts`), `notes-tasks.spec.ts` paieška apribota skiltimis; `05_activities` sustiprintas iki 43 patikrų (AFTER trigeriai, visi etapų pavadinimai, užrašo trumpinimas, `42501`); `AGENTS.md` 2.5 ir `README.md` (mini CRM paleidimas, testai, aplankai) atnaujinti; įdiegtas Codex CLI.
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (7.5-7.6 būsena, atviras Codex radinys)
- [[wiki/concepts/zinomos-problemos]] (E2E „strict mode“ dėl istorijos)

**Naujos įžvalgos:** testai tikrino, kad trynimas pavyksta, bet ne tai, ar sena istorija išlieka - tokią spragą rado tik adversarial review. `security-guard` OK, `test-quality-guardian` WARN (pataisyta). Kol Codex radinys neišspręstas, 7 užduotis nežymima `[x]`.

## 2026-12-13 - task-batch

**Šaltinis:** 8 užduotis (8.1-8.5) - `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md`, `docs/DECISIONS.md`
**Veiksmas:** naujas E2E `full-flow.spec.ts` (visas kelias + antro vartotojo izoliacija); pilna patikra ant švarios DB;
`completion-auditor` GO, `pre-deploy` ir `language-guard` WARN - pataisyta (pranešimų skyryba ir terminai, istorijos
dvitaškis, dviejų puslapių skaidymas, `tests/lib/supabase-server.test.ts`); `AGENTS.md` 2.4-2.5 papildyti.
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (8 užduoties būsena, istorijos eilutės formatas)

**Naujos įžvalgos:** istorijos tekstas kuriamas DB, todėl kalbos pataisa jame kainuoja migraciją ir `db reset`;
pigiau sutvarkyti rodymą programoje. `.env.example` Claude redaguoti negali - šablono likučius trina vartotojas.

## 2026-12-13 - task-batch

**Šaltinis:** 8 užduotis (8.6, pabaiga) - commit'as `45713e0`; `docs/reports/2026-12-13-mini-crm.md`, `README.md`
**Veiksmas:** ataskaita vartotojui su 6 ekrano nuotraukomis (produkcinis build'as, naujas bandomasis vartotojas);
`README.md` - mini CRM būsena „Įgyvendinta“, istorija išlieka ištrynus tėvą, `next dev` įspėjimas, CI `e2e` darbas;
8 užduotis `[x]` vartotojo sprendimu be pakartotinių testų. Mini CRM užduočių sąrašas baigtas.
**Paveikti puslapiai:**
- [[wiki/concepts/mini-crm]] (8.6, atviras mobilaus vaizdo radinys)
- [[wiki/concepts/zinomos-problemos]] (`next dev` lūžta ir be testų; Playwright `exact` vardams)

**Naujos įžvalgos:** nuotraukos ataskaitai pagavo tai, ko E2E nemato - 390 px pločio puslapis išlenda į šoną.
Patikrų įrodymai (`po-verify.sh status`) pasenę: po `d45146f` pilnas rinkinys nepaleistas.

## 2026-12-14 - manual

**Šaltinis:** commit'ai `f4eaa97`, `72cd245` ir šis (CI Supabase be Mailpit); `.github/workflows/ci.yml`,
`tests/e2e/smoke.spec.ts`
**Veiksmas:** CI papildytas darbu „Test (Playwright smoke)“ (registracija → atsijungimas → prisijungimas → kontaktas),
`node_modules` talpykla visuose darbuose, `test-results/` artefaktas nesėkmės atveju; vitest darbas pervadintas į
„Unit (vitest)“. Smoke darbas du kartus krito ant `supabase start` (užimtas prievadas 54324) - CI Supabase dabar be Mailpit.
**Paveikti puslapiai:**
- [[wiki/concepts/zinomos-problemos]] (nauja skiltis „CI (GitHub Actions)“)
- [[wiki/index.md]] (aprašymas)

**Naujos įžvalgos:** `node_modules` talpykla veikia - su ja lint ir tsc darbai ~20 s vietoj ~1 min. Pirmoji prievado
hipotezė (atsitiktiniai prievadai) nepasitvirtino; tikra priežastis nežinoma, todėl CI paliktas diagnostinis `ss` išrašas.

## 2026-12-16 - manual

**Šaltinis:** commit'ai `a59f02a`, `5027148`; neužcommit'intas Node 26 pakeitimas (`package.json`,
`.github/workflows/{ci,publish,self-heal}.yml`, `docs/DECISIONS.md`)
**Veiksmas:** registracija be sesijos → `/login?registered=1` su patvirtinimo pranešimu, `email_not_confirmed` LT tekstas;
`self-heal.yml` tik rankinis paleidimas (sprendimas `docs/DECISIONS.md`); projektas perkeltas iš Node 20 į 26
(`engines.node`, `@types/node ^26`, CI) dėl Dependabot `vitest` 5 atnaujinimo `ERESOLVE` Vercel'yje.
**Paveikti puslapiai:**
- [[wiki/concepts/zinomos-problemos]] (nauja skiltis „Bibliotekų atnaujinimai (Dependabot, Vercel)“)
- [[wiki/concepts/mini-crm]] (registracijos srautas internete)
- [[wiki/entities/obuolys-vibe]] (Node 26)
- `wiki/index.md` (aprašymas)

**Naujos įžvalgos:** `package.json` `engines.node` Vercel'yje turi pirmenybę prieš projekto nustatymą - Node versija
valdoma iš repo. Patikros su Node 26 žalios (lint, tsc, vitest, build); `vitest` 5 diegimas be konflikto patikrintas
tik `--dry-run`, patys testai su `vitest` 5 dar nepaleisti.

## 2026-12-16 - prd

**Šaltinis:** `docs/requirements/REQ-2026-12-16-001-pamirsau-slaptazodi.md`,
`docs/requirements/brainstorms/BRAINSTORM-2026-12-16-pamirsau-slaptazodi.md`
**Veiksmas:** suplanuotas slaptažodžio atkūrimas per nuorodą laiške (grill-me interviu, 4 vartotojo sprendimai);
sukurtas placeholder concept ir glosarijaus terminas „Slaptažodžio atkūrimas“.
**Paveikti puslapiai:**
- [[wiki/concepts/slaptazodzio-atkurimas]] (naujas)
- [[wiki/concepts/mini-crm]] (nuoroda „Susiję“)
- `wiki/index.md` (naujas įrašas)

**Naujos įžvalgos:** `PUBLIC_PATHS` prisijungusį nukreipia į `/deals`, todėl `/reset-password` turi likti saugomas,
o `/auth/confirm` reikia trečios „visada atviros“ kategorijos. Supabase dažnio riba taikoma tik egzistuojančiam
adresui - atskiras klaidos tekstas išduotų paskyrą. Lokaliai `rate_limit.email_sent` = 2/val. gali trukdyti E2E.

## 2026-12-16 - task-batch (planas)

**Šaltinis:** `docs/tasks/done/tasks-REQ-2026-12-16-001-pamirsau-slaptazodi.md`
**Veiksmas:** iš PRD sudarytos 6 užduotys su rizikos žymomis ir DoD; `po-lint tasks` - OK.
**Paveikti puslapiai:**
- [[wiki/concepts/slaptazodzio-atkurimas]] (užduočių struktūra, `redirect` už `try`)

**Naujos įžvalgos:** E2E laiško scenarijus CI'e bus praleidžiamas (Mailpit išjungtas), tad laiško kelią tikrina tik
lokalūs E2E; logiką dengia vienetiniai testai.

## 2026-12-16 - task-batch (įgyvendinta)

**Šaltinis:** `docs/tasks/done/tasks-REQ-2026-12-16-001-pamirsau-slaptazodi.md` (užduotys 1-6, neįkomituota šaka `side`)
**Veiksmas:** įgyvendintas slaptažodžio atkūrimas: `/forgot-password`, `/auth/confirm` (puslapis su „Tęsti“),
`/reset-password`, `NoticeToast`, LT laiško šablonas, E2E su Mailpit; `AGENTS.md` 2.4 ir `docs/DECISIONS.md` atnaujinti.
**Paveikti puslapiai:**
- [[wiki/concepts/slaptazodzio-atkurimas]] (būsena, „Įgyvendinimas“)
- [[wiki/concepts/zinomos-problemos]] (nauja skiltis „Slaptažodžio atkūrimas“)
- [[wiki/concepts/mini-crm]] (A3 papildymas: nauji keliai ir veiksmai)
- `wiki/index.md` (aprašymas)

**Naujos įžvalgos:** nuoroda laiške neturi pati kurti sesijos (skeneriai, svetimos nuorodos) - POST mygtukas.
`requireUser()` meta išimtį: gaudyti `try`, `redirect()` - už jo. Supabase tikrai grąžina `same_password`.
`signOut({ scope: "others" })` realiai atšaukia kito įrenginio raktą (`refresh_token_not_found`), dabartinė sesija
lieka. Lokali `email_sent` riba su Mailpit netaikoma.

