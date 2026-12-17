---
type: decisions
created: 2026-12-06
updated: 2026-12-12
---

# Sprendimų žurnalas

Svarbūs projekto sprendimai chronologine tvarka. Naują sprendimą pridėk apačioje (data, sprendimas, priežastis), tada paleisk `mempalace mine .`.

---

## 2026-12-06 — Mini CRM apimtis (scope A)

**Šaltiniai:** `docs/superpowers/specs/2026-12-06-mini-crm-design.md, docs/requirements/REQ-2026-12-06-001-mini-crm.md`

**Sprendimas:** kuriamas asmeninis mini CRM mokymosi tikslu ant `obuolys-vibe` (Next.js 16.2) starterio. CSV importo ir eksporto nėra. Duomenų bazė - vietinė Supabase per Docker. Kodą rašo Claude pagal dizaino dokumentą ir PRD, naudodamas projekto POW workflow (PRD → tasks → implementacija → verifikacija).

**Priežastis:** vartotojas mokosi ir nėra programuotojas, todėl mažesnė apimtis reiškia suprantamą ir užbaigiamą projektą. Rinkos tyrimas (HubSpot, Pipedrive, Attio, Folk) parodė MVP minimumą: kontaktai, įmonės, sandoriai su pipeline, užrašai ir veiklos.

**Dokumentai:** `docs/superpowers/specs/2026-12-06-mini-crm-design.md` (patvirtintas), `docs/requirements/REQ-2026-12-06-001-mini-crm.md` (FR-1…FR-12).

---

## 2026-12-06 — FR-5a: susietų įrašų nuosavybė tikrinama RLS `EXISTS` sąlyga

**Šaltiniai:** `docs/requirements/REQ-2026-12-06-001-mini-crm.md`

**Sprendimas:** kai įrašas rodo į kitą įrašą (pvz. sandoris → kontaktas ar įmonė), RLS `INSERT`/`UPDATE` politika su `EXISTS` patikrina, kad susietas įrašas priklauso tam pačiam vartotojui.

**Priežastis:** Postgres foreign key patikra apeina RLS. Be `EXISTS` vartotojas galėtų prisegti svetimą kontaktą, jei žino jo id.

**Atmesta alternatyva:** tikrinti tik serverio kode. Duomenų bazės lygio apsaugos neapeina joks kodo kelias.

**Kompromisas:** šiek tiek sudėtingesnės politikos, bet saugumas garantuotas pačioje duomenų bazėje.

---

## 2026-12-06 — FR-6: automatiniai laukai per DB trigger'ius

**Šaltiniai:** `docs/requirements/REQ-2026-12-06-001-mini-crm.md`

**Sprendimas:** automatiniai laukai (pvz. `updated_at`, veiklų istorija) pildomi Postgres trigger'iais, o ne logika Server Actions kode.

**Priežastis:** trigger'is suveikia visada, nepriklausomai nuo to, kuris kodo kelias keičia duomenis, todėl jo negalima „pamiršti“.

**Atmesta alternatyva:** logika aplikacijos kode - dubliavimo ir pamiršimo rizika.

**Kompromisas:** logika mažiau matoma TypeScript kode; ją būtina dokumentuoti migracijose (su `UP` + `DOWN`).

---

## 2026-12-06 — Mini CRM technologijų taisyklės (Next.js 16.2, Tailwind 4, Supabase)

**Šaltiniai:** `docs/superpowers/specs/2026-12-06-mini-crm-design.md`

Iš Context7 tyrimo:

- **Next.js 16.2:** Turbopack numatytasis; `middleware` pakeistas `proxy.ts`; React 19.2.
- **Cache atnaujinimas:** naudoti `revalidatePath`, ne `updateTag` (`updateTag` veikia tik su `cacheComponents`, kurio neįjungiame).
- **Tailwind v4:** CSS-first konfigūracija per `@theme` `globals.css` faile, be `tailwind.config.js`.
- **Supabase:** publishable raktai (ne senas anon key); serveryje `getClaims()` vartotojo tapatybei; RLS politikose rašyti `(select auth.uid())`, ne `auth.uid()` - greičiau, nes įvertinama vieną kartą užklausai.

**Priežastis:** mokymo duomenys gali būti pasenę, o šios versijos turi lūžtančių pakeitimų (`AGENTS.md`: „This is NOT the Next.js you know“).

---

## 2026-12-10 — Darbo aplinka - WSL (Ubuntu 26.04)

Projektas: `/mnt/d/git/obuolys-vibe`.

- Skriptus leisti su `bash -l` (kad `PATH` turėtų `npx`).
- `node_modules` perinstaliuoti su `npm ci` WSL viduje - Windows binarai Linux'e neveikia.
- Playwright MCP reikia Google Chrome: `npx playwright install chrome`; ffmpeg klaida Ubuntu 26.04 nekenksminga. Bibliotekos: `libnss3 libnspr4 libasound2t64`.
- `sudo npx` neveikia - `sudo` išvalo `PATH`.
- MemPalace: WSL rūmai pagrindiniai, wing `obuolys_vibe` (`mempalace.yaml`).
- Windows Git Bash: `claude mcp add … cmd /c` gadina kelią → `MSYS_NO_PATHCONV=1`.
- Vitest Windows'e leisti iš `D:\` (didžioji raidė).

Patikrinta WSL: `npm run build`, `lint`, `vitest` praeina; E2E testų dar nėra.

---

## 2026-12-11 — ponas-obuolys įskiepio šaltinis - `irmastnt/cwk`

**Šaltiniai:** `.claude/settings.json`

**Sprendimas:** `.claude/settings.json` → `extraKnownMarketplaces."ponas-obuolys-workflow"` rodo į GitHub `irmastnt/cwk`, `enabledPlugins` įjungia `ponas-obuolys@ponas-obuolys-workflow`, o `autoUpdate: true` įrašytas projekto nustatymuose.

**Priežastis:** naudojama vartotojo `cwk` versija visame projekte. `po-bootstrap.sh autoupdate` neleidžiamas, nes jis į `~/.claude/settings.json` įrašytų originalią saugyklą `ponas-obuolys/ponas-obuolys-workflow`. Todėl `BOOT verify` rodo „auto-update neįjungtas“ - tai tikėta, nes jis tikrina tik globalius nustatymus.

**Žinoma problema:** `cwk` repo `.sh` skriptai saugomi kaip `100644` (be vykdymo teisės), todėl matosi „hook failed“. Taisymas - `cwk` šaka `fix/executable-scripts`; laikinai - `chmod +x` plugin cache kataloge.

---

## 2026-12-11 — `AGENTS.md` kanoninis, `CLAUDE.md` plonas adapteris

**Šaltiniai:** `AGENTS.md, CLAUDE.md`

**Sprendimas:** visos projekto instrukcijos (Karpathy principai, konstitucija, CWK skyrius) gyvena `AGENTS.md`. `CLAUDE.md` turi tik `@AGENTS.md` importą ir „Claude pastabos“. Naujas taisykles rašyti į `AGENTS.md`.

**Priežastis:** viena tiesos vieta abiem aplinkoms (Claude ir Codex); docs-gate nebeblokuoja dėl nesinchronizuotų kopijų.

**Pamoka:** pirmą kartą migracija buvo padaryta neprašius ir atmesta; vėliau vartotojas ją pasirinko pats (`/po-adapt` 7a). Struktūrinių pakeitimų nedaryti be aiškaus sutikimo. Migracija commit'inama kartu (`AGENTS.md` + `CLAUDE.md`), nes docs-gate tikrina, kad visas senas `CLAUDE.md` turinys perkeltas į `AGENTS.md`.

---

## 2026-12-11 — Commit patikros konfigūracija po `/po-adapt`

**Šaltiniai:** `.po-config.json, .claude/hooks/pre-commit.sh`

`/po-adapt` atsakymai: `1c; 2c; 2.1a; 3a; 4a; 5b; 6a; 7a; 8a; 9b; 10a; 11a; 12b`.

- Režimas `combined` - vienas `claude --model sonnet` kvietimas.
- `enabled_guards`: `risk-assessor`, `file-size-guard`, `security-guard`, `test-coverage-guard`, `db-migration-guard`, `dependency-guardian`. `language-guard` sąmoningai išjungtas (naudoti rankiniu `/po-lang-review`).
- Tikrintojų aprašai `.claude/po-guards/`; projekto `pre-commit.sh` pataisytas ieškoti ten ir užfiksuotas `po-sync.sh pin` (git paleidiklis pasitiki tik `.git/po-trusted.sha256` sumomis).
- `wiki_gate` ir `docs_gate` blokuoja nuo 3 commit'ų atsilikimo; docs stebimi aplankai: `app/`, `lib/`, `components/`, `supabase/migrations/`; atskaitos taškas `0f78f3e`.
- docs-gate neišjunginėti (vartotojas atmetė `block_commit_on_drift=false`).
- Automatinis Prettier formatavimas, `danger_guard`, `verify_gate` = `remind`; būsenos juosta globaliai; seni `.claude/agents` dublikatai palikti (9b).
- `.claude/settings.local.json` išimtas iš git ir įtrauktas į `.gitignore`.

**Gotcha:** jei `.po-config.json` yra staged, patikra naudoja HEAD reikšmes (apsauga nuo nusileidimo), todėl konfigūracijos pakeitimus commit'inti atskirai.

---

## 2026-12-11 — Darbo susitarimai su vartotoju

- Vartotojas commit'ina pats. Claude necommit'ina ir nepush'ina be aiškaus prašymo - tik pasiūlo komandas.
- Vartotojas nėra programuotojas: aiškinti lietuviškai, paprastai, be žargono, visada su „kodėl“.
- Struktūros neperdaryti neprašius.
- Saugos patikros neišjungiamos kaip „lengvas sprendimas“ - ieškoti būdo, kad patikra praeitų teisingai.
- Wiki drift priminimą galima nutildyti (`git rev-parse HEAD > .claude/.wiki-drift-last-prompted`) tik kai commit'ai yra vien konfigūracija.
- MemPalace: pokalbių nuorašai lieka tik kompiuteryje; sprendimai saugomi git'e faile `docs/DECISIONS.md`.

---

## 2026-12-13 — E2E ir RLS testai CI'e su vietiniu Supabase

**Šaltiniai:** `.github/workflows/ci.yml`, `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md` 8.2

- Pasirinktas variantas A: CI darbas `e2e` paleidžia `npx supabase start`, perduoda programai tik `NEXT_PUBLIC_SUPABASE_URL` ir `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, tada `npm run test:rls` ir `npm run test:e2e`.
- Kodėl: po 3 užduoties programa be duomenų bazės neveikia; alternatyva (E2E tik lokaliai) leistų klaidoms patekti į `main` nepastebėtoms. Kaina - ilgesnė CI patikra.

---

## 2026-12-13 — Mini CRM įgyvendinimo sprendimai

**Šaltiniai:** `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md`, `wiki/concepts/mini-crm.md`

- **Sumų formatas „2 400 €“** (euro ženklas po sumos, nelaužiamas tarpas; centai tik jei yra) - vartotojo sprendimas,
  keičia dizaino „€2 400“, nes lietuviškai natūraliau ir atitinka lauką „Suma, €“.
- **FR-6a pažodžiui:** jei sandoris turi kontaktą su įmone, o įmonė tuščia - ji užpildoma (ir išvalius). Kad sandoris
  liktų „Be įmonės“, reikėtų keisti reikalavimą.
- **`?company=` filtras:** naudojamas tik jei tai vartotojo įmonės id; kitaip rodomi visi sandoriai, be klaidos.
- **E2E visada prieš produkcinį build'ą**, ir lokaliai: `next dev` ant WSL `D:` disko duoda nestabilius rezultatus.
- **Playwright 1.66, `@dnd-kit/react` 0.5.4, `@vitest/coverage-v8`** pridėti; vilkimas per `useDraggable`/`useDroppable`,
  kortelė numetama stulpelio gale (rikiavimo stulpelio viduje nėra).
- **Darbo eiga:** lygiagretūs agentai tik su nesikertančiais failais; build'ą ir pilną E2E leidžia tik orkestratorius;
  užduotis skelbiama baigta tik po POST tikrintojų ir `completion-auditor` GO.

---

## 2026-12-13 — Veiklos istorija išlieka ištrynus kontaktą ar įmonę

**Šaltiniai:** `supabase/migrations/20261213200314_activities_keep_history.sql`, Codex adversarial review (7 užduotis)

- Pasirinktas variantas A: `activities.contact_id` ir `company_id` dabar `on delete set null` (buvo `cascade`).
  Ištrynus kontaktą, jo sandorių istorija lieka įmonės puslapyje; ištrynus įmonę - kontaktų istorija lieka kontakto puslapyje.
- Kodėl: FR-6 reikalauja pilnos, nesuklastojamos istorijos; kaskada tyliai ištrindavo visus ankstesnius įrašus.
- Kaina: ištrinto kontakto užrašų ir užduočių įrašai lieka DB be jokios nuorodos, todėl ekrane nematomi.
  Vartotojo ištrynimas (`auth.users`) vis dar ištrina visą jo istoriją.
- Atmesta: B (istorija ištrinama kartu su kontaktu ar įmone).

---

## 2026-12-13 — Galutinė patikra (8 užduotis): kalba ir kas atidėta

**Šaltiniai:** `docs/tasks/tasks-REQ-2026-12-06-001-mini-crm.md` 8.4, `language-guard` ir `pre-deploy` ataskaitos

- **Istorijos eilutė „Sukurta: Kontaktas „Jonas““:** po veiksmo etiketės dedamas dvitaškis (`ActivityList`).
  Kodėl: kalbos peržiūra pažymėjo didžiąją raidę ir giminės nederinimą („Sukurta Užrašas“); dvitaškis tai išsprendžia
  be DB pakeitimo. Atmesta (kol kas): perrašyti `activity_summary()` SQL - reikėtų naujos migracijos, testų ir `db reset`.
- **UI pranešimai** (validacija, toast) - pilni sakiniai su tašku; naujas įrašas visur „sukurtas/sukurta“ (ne „pridėtas“).
- **Atidėta:** `DealForm` (57 eil.) ir `KanbanBoard` (51 eil.) neskaidomi - vos virš ribos; ilgi testai paliekami
  (vientisas scenarijus); CI padengimo slenkstis (`coverage.thresholds`) - atskiras sprendimas.
- **E2E „visas kelias“** (`tests/e2e/full-flow.spec.ts`) etapą keičia per redagavimo dialogą; vilkimą tikrina `deals.spec.ts`.

---

## 2026-12-16 — Rankinis self-heal paleidimas pataisytas

**Šaltiniai:** `.github/workflows/self-heal.yml`

- Rankinis paleidimas nieko nedarė: darbo sąlyga tikrino `workflow_run` duomenis, kurių rankiniu būdu nėra.
- Dabar paleidžiant nurodoma šaka; workflow pats randa naujausią tos šakos CI ir tęsia tik jei jis nepavyko (ne `main`).
- Žurnalai imami iš nepavykusių darbų per `gh api .../jobs/<id>/logs` (artefaktuose jų nebuvo,
  o `gh run view --log-failed` grąžino tuščią failą). Guard'ų žingsniui perduotas `ANTHROPIC_API_KEY`.
- Automatinis paleidimas lieka išjungtas (žr. žemiau).

---

## 2026-12-16 — Automatinis taisymas (self-heal) išjungtas

**Šaltiniai:** `.github/workflows/self-heal.yml`, harness audit (E1, HA-1–HA-3)

- Pasirinktas variantas A: workflow nebepasileidžia automatiškai po CI nesėkmės (`on: workflow_dispatch`).
  Kodėl: Claude buvo leidžiamas be leidimų patikros (`--dangerously-skip-permissions`) su nepatikimais CI žurnalais,
  `ANTHROPIC_API_KEY` ir rašymo teisėmis į repo; `workflow_run` veikia repo teisėmis net su svetimu kodu.
  Be to, jis ieškojo `*.txt` žurnalų artefaktuose, todėl Claude beveik niekada ir nepaleisdavo.
- Kartu pataisyta (HA-1–HA-3): Claude nebedaro commit'o (guard'ai tikrindavo tuščią pakeitimą), workflow sustoja,
  jei Claude nieko nepakeitė, `.self-heal/` žurnalai nepatenka į commit'ą, pašalintas perteklinis „perskaityk CLAUDE.md“.
- Atmesta (kol kas): B (palikti ir sutvirtinti) - prieš įjungiant reikia: tik savos šakos, `persist-credentials: false`,
  `--allowedTools`, AI žingsnis be rašymo teisių, `main` šakos apsauga.

---

## 2026-12-16 — Node.js 20 → 26 (LTS)

**Šaltiniai:** Vercel bandomosios versijos klaida (Dependabot `testing-a076fb229b`: `ERESOLVE`, `vitest@5.1.2`)

- Projektas pereina prie Node 26: `package.json` `engines.node = "26.x"` (Vercel jį naudoja vietoj projekto
  nustatymo), `@types/node ^26`, CI, `publish.yml` ir `self-heal.yml` - `26`.
  Kodėl: `vitest` 5 ir `@testing-library/jest-dom` 8 reikalauja Node ≥ 22, Node 20 nebepalaikomas nuo 2026-04;
  vietoje jau naudojamas Node 26.
- Atmesta: Node 24 (vartotojas pasirinko 26 LTS); likti prie `vitest` 4 (konfliktas tik atidedamas).

---

## 2026-12-16 — Slaptažodžio atkūrimas („Pamiršau slaptažodį“)

**Šaltiniai:** `docs/requirements/REQ-2026-12-16-001-pamirsau-slaptazodi.md`,
`docs/tasks/done/tasks-REQ-2026-12-16-001-pamirsau-slaptazodi.md`

- Laiško nuoroda su `token_hash` (`/auth/confirm?token_hash=…&type=recovery`), ne PKCE `?code=`.
  Kodėl: veikia ir kitoje naršyklėje ar įrenginyje (dažnai laiškas atidaromas telefone). Kaina - laiško šabloną
  reikia keisti: lokaliai `supabase/templates/recovery.html`, produkcijoje 👤 Supabase valdymo puslapyje.
- `/auth/confirm` nuoroda pati nieko neprijungia: puslapis su mygtuku „Tęsti“, žetonas panaudojamas tik paspaudus.
  Kodėl: pašto saugos skeneriai atidaro nuorodas ir sunaudotų vienkartinį žetoną; be to, svetima nuoroda tyliai
  neprijungia aukos prie svetimos paskyros. `/reset-password` rodo, kurios paskyros slaptažodis keičiamas.
- Atsakymas į užklausą visada tas pats („Jei šiuo adresu yra paskyra…“), net pasiekus laiškų ribą.
  Kodėl: kitaip puslapis išduotų, kas užsiregistravęs.
- Pakeitus slaptažodį atjungiamos kitos tos paskyros sesijos (`signOut({ scope: "others" })`); nepavykus -
  įspėjimas, ne tylus „pavyko“. Kodėl: atkūrimas dažnai reiškia, kad kažkas kitas pateko į paskyrą.
- Nukreipimai tik į fiksuotus kelius (jokio `next` parametro); pranešimai po nukreipimo - tik iš fiksuoto sąrašo
  (`components/app/notice-toast.tsx`), adresas parenka raktą, ne tekstą.
- Atidėta (vartotojo sprendimas): CAPTCHA užklausai, Next.js atnaujinimas, draudimas rodyti programą svetimuose
  rėmeliuose; ar prisijungęs gali keisti slaptažodį be senojo (Supabase numatyta - leidžia) - sprendžia vartotojas.
