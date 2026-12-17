---
type: concept
created: 2026-12-12
updated: 2026-12-16
sources:
  - package.json
  - .github/workflows/ci.yml
  - supabase/migrations/20261213183150_activities_triggers.sql
  - .claude/hooks/pre-commit.sh
  - .claude/settings.json
  - .po-config.json
  - tests/e2e/deals.spec.ts
  - tests/e2e/password-reset.spec.ts
  - supabase/templates/recovery.html
---

# Žinomos problemos ir jų sprendimai

Spąstai, į kuriuos šiame projekte jau buvo patekta. Kiekvienam: simptomas, priežastis, ką daryti.
Bendras kontekstas: [[wiki/concepts/pow-workflow]], [[wiki/entities/obuolys-vibe]].

## Commit patikra

### Patikra „randa raktą“ savo pačios faile

- **Simptomas:** commit'inant `.claude/hooks/pre-commit.sh` patikra blokuoja su `credential-URL`.
- **Priežastis:** komentare buvo pavyzdys `scheme://user:pass@host`, kuris atitinka tos pačios patikros
  raktų paieškos šabloną. Tikro rakto nėra.
- **Ką daryti:** komentarą perrašyti su tarpais (dabar: `scheme :// [user] : pass @ host`). Jei įskiepio
  atnaujinimas grąžina originalią kopiją ir blokavimas pasikartoja - pakartoti tą patį perrašymą ir
  `po-sync.sh pin`.

### Visi tikrintojai grąžina WARN „negrąžino SECTION“

- **Simptomas:** kiekvienas AI tikrintojas tyliai nukrenta į WARN be verdikto.
- **Priežastis:** commit patikra paleidžia `claude --print` projekto kataloge, todėl įsikelia projekto
  `.claude/settings.json` hook'ai. `type: "prompt"` Stop hook'as privertė modelį atsakinėti apie
  build/test vietoj `SECTION <guard>: ...` eilučių.
- **Ką daryti:** pirmiausia patikrinti projekto Stop / prompt hook'us. Patikrinimas: paleisti su
  `--setting-sources user` - jei tada veikia, kaltas projekto nustatymas.

### Konfigūracijos pakeitimas „neįsigalioja“ commit'e

- **Priežastis:** jei `.po-config.json` yra tarp commit'inamų failų, patikra naudoja HEAD versijos
  reikšmes (apsauga nuo nusileidimo).
- **Ką daryti:** konfigūracijos pakeitimus commit'inti atskirai nuo kitų.

## Windows aplinka

### Vitest: „failed to find the current suite“

- **Priežastis:** paleidžiant iš Git Bash kelias tampa `<diskas>:/...` (mažoji raidė), modulis įkeliamas
  dukart. Tai ne kodo klaida.
- **Ką daryti:** leisti iš kelio su didžiąja raide:
  `cmd //c "cd /d <DISKAS>:\<kelias>\obuolys-vibe && npx vitest run"`. WSL aplinkoje šios problemos nėra.

### `claude mcp add ... cmd /c npx` - serveris neprisijungia (timeout)

- **Priežastis:** Git Bash `/c` paverčia `C:/`, todėl užregistruojama `Args: C:/ npx ...`.
- **Ką daryti:** `MSYS_NO_PATHCONV=1 claude mcp add <vardas> -- cmd /c npx -y <paketas>`. Naujas MCP
  serveris įsikelia tik perkrovus Claude Code.

## Commit patikra (papildymas 2026-12-13)

### `secret-scan`: „credential-URL“ ne tame faile, kurį įtari
- **Simptomas:** commit'as su `supabase/config.jsonc` sustabdomas „credential-URL“.
- **Priežastis:** patikra žiūri į visus staged failus kartu; kaltas buvo `.env.example` su
  `DATABASE_URL` su vartotoju ir slaptažodžiu adrese (`postgresql://` + `vartotojas:slaptažodis` + `@...`) (net vietinis numatytasis slaptažodis atitinka šabloną).
- **Ką daryti:** `.env.example` laikyti tik `NEXT_PUBLIC_SUPABASE_URL` ir `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

### `wiki-gate` stabdo, nors wiki „atnaujintas“
- **Priežastis:** skaičiuojami commit'ai po paskutinio commit'o, kuris lietė **`wiki/log.md`** (ne bet kurį wiki failą);
  riba 3 (įskaitant dabartinį).
- **Ką daryti:** kiekvieną kodo commit'ą daryti kartu su `wiki/log.md` įrašu arba pirma commit'inti `wiki/`.

## WSL aplinka (2026-12-13)

### `npm run test:e2e`: „Executable doesn't exist … chromium_headless_shell-1217“
- **Priežastis:** Playwright 1.59 neatsisiunčia naršyklės Ubuntu 26.04.
- **Ką daryti:** `@playwright/test` ≥ 1.66 (naudoja jau esančią `chromium-1259`).

### E2E atsitiktinai krenta: puslapis „neatgyja“, nukreipimas ar vilkimas nesuveikia
- **Priežastis:** `next dev` projekte ant `D:` (WSL 9p) lygiagrečių testų metu atiduoda nepilnus JS failus
  (trace: „Unexpected end of input“, ChunkLoadError). Du dev serveriai / build'ai vienu metu gadina `.next`.
- **Ką daryti:** E2E visada su `npm run build && npm run start` (`playwright.config.ts`); lygiagrečiai dirbant
  agentams build'ą ir E2E leisti tik vienam.
- **2026-12-13:** tas pats nutiko ir vienam `npm run dev` be testų, iškart po nutraukto build'o: `/login` → 500,
  `ChunkLoadError` … „missing ) after argument list“. Ekrano nuotraukoms ar rankiniam tikrinimui taip pat naudoti
  `npm run build && npm run start`.

### dnd-kit pelės vilkimas E2E nepasileidžia
- **Priežastis:** vilkimas prasideda po 200 ms arba 5 px, bet nutrūksta, jei pelė pajuda > 10 px anksčiau nei
  suveikia laikmatis (apkrovoje jis vėluoja).
- **Ką daryti:** E2E pirmas judesys 6 px, tada į tikslą.

### E2E: vilkimas po formos išsaugojimo nesuveikia (su produkciniu build'u - visada)
- **Priežastis:** užsidarančio dialogo permatomas fonas (`fixed inset-0`) dar ~0,2 s dengia lentą; pelės paspaudimas
  tenka jam, todėl dnd-kit vilkimas neprasideda ir `moveDeal` nesiunčiamas. Greitas produkcinis build'as pasiekia
  vilkimą per tą laiką, lėtas `next dev` - tik kartais. Ne programos klaida.
- **Ką daryti:** prieš pelės veiksmus po dialogo - `await expect(page.getByRole("dialog")).toBeHidden()`
  (`tests/e2e/deals.spec.ts` `dragTo`).

### Playwright: `getByRole("option", { name: "Ona" })` randa ir „Jonas“
- **Priežastis:** `name` pagal nutylėjimą ieško dalies teksto, nepaisydamas didžiųjų raidžių („J**ona**s“).
- **Ką daryti:** trumpiems vardams `{ name: "Ona", exact: true }` (pasirinkimuose ir nuorodose).

### Vitest `--coverage.include` su `app/(app)/...` nieko neranda
- **Priežastis:** skliaustai - šablono simboliai; kartojant `--coverage.include` lieka tik paskutinis.
- **Ką daryti:** `--coverage.include='{app/**/deals/**,components/deals/**}'`.

### Claude negali liesti `.env*`, `db reset`, `psql`
- Leidimai draudžia; tai vartotojo žingsniai. Leidžiama: `npx supabase start/status/test db`,
  `npx supabase migration up` (pritaiko naujas migracijas be trynimo).

## Duomenų bazė ir trigeriai (2026-12-13)

### FK kaskada „pro šalį“ paleidžia trigerius tame pačiame lygyje
- **Simptomas:** ištrynus kontaktą ar vartotoją, trynimas krenta su `23503 ... activities_contact_id_fkey`
  (arba `activities_user_id_fkey`); istorijoje atsiranda „triukšmo“ įrašų apie `set null`.
- **Priežastis:** FK `on delete cascade / set null` veiksmų sukelti trigeriai vykdomi tame pačiame
  `pg_trigger_depth()` lygyje kaip ir paties vartotojo veiksmas, todėl `pg_trigger_depth() > 1` jų neatpažįsta.
  Trigeris bando įrašyti nuorodą į jau ištrintą „tėvą“.
- **Ką daryti:** kaskadą atpažinti pagal tai, kad `OLD` eilutės tėvo (savininko, kontakto, įmonės) nebėra -
  `public.activity_parent_deleted()` migracijoje `20261213183150_activities_triggers.sql`.

### `results_eq`: „could not determine which collation to use“
- **Priežastis:** `pg_class.relname::text` turi `C` rikiavimą, o tekstinis literalas - numatytąjį.
- **Ką daryti:** `relname::text collate "default"` ir lyginti per `is()`.

### Commit patikra: „nėra testų“, nors testai yra
- **Simptomas:** AI tikrintojas blokuoja, nes kodas „be testų“, nors `tests/...` failai egzistuoja ir praeina.
- **Priežastis:** tikrintojas mato tik `git diff --cached`. Anksčiau commit'inti ir nekeisti testai į jį nepatenka.
  Taip pat blokuoja, jei commit'e trūksta failų, nuo kurių kodas priklauso (pvz. nepažymėti `lib/auth/`).
- **Ką daryti:** commit'inti kodą kartu su jo testais ir visomis priklausomybėmis; `--no-verify` nenaudoti.

### E2E: „strict mode violation“ kontakto puslapyje po istorijos atsiradimo
- **Simptomas:** `getByRole("listitem").filter({ hasText: "<užrašo tekstas>" })` randa 2 elementus.
- **Priežastis:** veiklos istorija kartoja užrašų ir užduočių tekstą („Užrašas: …“, „Užduotis „…““).
- **Ką daryti:** eilutes ieškoti tik savo skiltyje - `section` su antrašte „Užrašai“ / „Užduotys“
  (`tests/e2e/notes-tasks.spec.ts` `noteRow()`, `taskRow()`); istorijos skiltis - `region` „Veiklos istorija“.

## CI (GitHub Actions) (2026-12-14)

### `supabase start` CI'e: „failed to bind host port 0.0.0.0:54324/tcp: address already in use“
- **Simptomas:** darbas „Test (Playwright smoke)“ krenta dar prieš testus, ant `supabase_inbucket_*` (Mailpit)
  konteinerio; tame pačiame paleidime „E2E + RLS“ su tais pačiais žingsniais praeina. Kartojosi 2 kartus iš eilės.
- **Priežastis:** prievadą 54324 GitHub kompiuteryje jau kažkas laiko; kas - nenustatyta. Atsitiktinių išeinančių
  prievadų intervalo perkėlimas (`sysctl net.ipv4.ip_local_port_range`) nepadėjo, tai ne ta priežastis.
- **Ką daryti:** CI Supabase leisti be Mailpit - `npx supabase start -x mailpit` (laiškų nereikia, el. pašto
  patvirtinimas išjungtas). Prieš startą `ci.yml` išrašo `ss -ltnp` Supabase prievadams - jei vėl strigs, žurnale
  matysis, kas užėmė prievadą.

### Raudonas CI be ekrano nuotraukų
- **Priežastis:** jei krenta paruošimo žingsnis (pvz. `supabase start`), testai nepasileidžia ir `test-results/` nėra;
  įkėlimas parašo „No files were found“. Tai ne įkėlimo klaida - žiūrėti nukritusio žingsnio žurnalą
  (`gh run view <id> --log-failed`).

## Prisijungimas internete (Vercel + Supabase) (2026-12-16)

### Lokaliai po registracijos įleidžia, produkcijoje - ne
- **Priežastis:** lokaliai el. pašto patvirtinimas išjungtas (`supabase/config.jsonc`), internetiniame Supabase
  projekte - įjungtas pagal nutylėjimą. `signUp` negrąžina sesijos, prisijungimas krenta su `email_not_confirmed`.
- **Ką daryti:** registracija be sesijos nukreipia į `/login?registered=1` („laiškas išsiųstas“), `email_not_confirmed`
  turi savo LT tekstą (`lib/auth/errors.ts`). Supabase Auth → URL Configuration: Site URL ir Redirect URLs turi būti
  Vercel adresas, kitaip laiško nuoroda veda į `localhost`. Įmontuotas Supabase paštas - tik keli laiškai per valandą.

### E2E testai „nemato“ naujo kodo
- **Priežastis:** `playwright.config.ts` turi `reuseExistingServer` - jei `localhost:3000` jau veikia senas
  `next start`, testai eina prieš seną build'ą.
- **Ką daryti:** patikrinti `ss -ltnp | grep 3000`; svetimo proceso nežudyti, o paleisti savo `npx next start -p 3100`
  ir `PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test ...`.

## Bibliotekų atnaujinimai (Dependabot, Vercel) (2026-12-16)

### Vercel bandomoji versija: `npm error ERESOLVE` (`vitest@5`, `@types/node`)
- **Priežastis:** `vitest` 5 ir `@testing-library/jest-dom` 8 reikalauja Node ≥ 22 (`@types/node ^22 || >=24`),
  o projektas buvo Node 20 (`@types/node ^20`). Dependabot keičia tik bibliotekas, ne Node versiją.
- **Ką daryti:** projektas perkeltas į Node 26 - `package.json` `engines.node = "26.x"` (Vercel jį naudoja vietoj
  projekto nustatymo), `@types/node ^26`, workflow'ai `26` (`docs/DECISIONS.md` 2026-12-16). Sena Dependabot šaka
  pati nepasitaiso: po pakeitimo `main` šakoje PR'e parašyti komentarą `@dependabot rebase`.
- **Patikrinti iš anksto:** `npm view <paketas>@<versija> engines peerDependencies` ir
  `npm install --dry-run <paketai>` - parodo konfliktą nieko nekeičiant.

## Slaptažodžio atkūrimas (2026-12-16)

### 👤 Produkcijoje laiškas angliškas, o nuoroda „nieko nedaro“
- **Priežastis:** `supabase/templates/recovery.html` ir `config.jsonc` `auth.email.template` galioja tik vietiniam
  Supabase. Internetiniame projekte lieka standartinis šablonas su `{{ .ConfirmationURL }}`, kuris neveda į
  `/auth/confirm?token_hash=…`.
- **Ką daryti:** 👤 Supabase valdymo puslapyje Authentication → Emails → „Reset password“: antraštė
  „Slaptažodžio atkūrimas – Mini CRM“, turinys - `supabase/templates/recovery.html`. Site URL - Vercel adresas.

### Lokaliai laiškų riba (`email_sent: 2`) netrukdo
- **Faktas:** `rate_limit.email_sent` taikomas tik su išoriniu SMTP; su Mailpit per valandą išsiųsta daugiau nei 8 laiškai,
  E2E kartotas 4 kartus iš eilės - žalias. Ribos keisti nereikėjo. Produkcijoje (įmontuotas paštas) riba reali.

### Programos siųstame laiške `token_hash` prasideda `pkce_`
- **Priežastis:** serverio klientas (`@supabase/ssr`) naudoja PKCE, todėl žetonas turi priešdėlį `pkce_`.
  Nuoroda vis tiek veikia kitoje naršyklėje (patikrinta). Žetono formos tikrinimas `isTokenHash` jį leidžia;
  admin `generate_link` žetonai - be priešdėlio.

### E2E: el. paštas įrašomas į kito puslapio lauką
- **Simptomas:** paspaudus „Pamiršote slaptažodį?“ ir iškart `getByLabel("El. paštas").fill()`, forma siunčiama
  tuščia („Įveskite el. pašto adresą.“).
- **Priežastis:** `/login` irgi turi lauką „El. paštas“ - `fill` suveikia senajame puslapyje prieš perėjimą.
- **Ką daryti:** po paspaudimo nuorodos pirma `await expect(page).toHaveURL(/\/forgot-password$/)`.

### E2E be Mailpit
- CI Supabase leidžiamas `-x mailpit`, todėl `password-reset.spec.ts` laiško scenarijus praleidžiamas
  (`test.skip` tik kai `CI` nustatytas); lokaliai be Mailpit testas KRENTA („paleisk `npx supabase start`“), kad
  netyčia nepraleistų kritinio kelio. Blogos nuorodos testas vyksta visada. Patikrinta sustabdžius Mailpit konteinerį.
