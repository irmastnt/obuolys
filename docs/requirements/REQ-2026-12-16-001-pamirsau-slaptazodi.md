# REQ-2026-12-16-001: Pamiršau slaptažodį (slaptažodžio atkūrimas per el. paštą)

> Discovery (vartotojo sprendimai ir jų priežastys): `docs/requirements/brainstorms/BRAINSTORM-2026-12-16-pamirsau-slaptazodi.md`.
> Ankstesnis PRD (prisijungimo pagrindas): `docs/requirements/REQ-2026-12-06-001-mini-crm.md` (FR-3, FR-3a, FR-3b).
> Žinomi spąstai: `wiki/concepts/zinomos-problemos.md` („Lokaliai po registracijos įleidžia, produkcijoje - ne“).

## User need (viena eilutė)

Vartotojas, pamiršęs slaptažodį, nori pats per laišką el. paštu nusistatyti naują ir vėl patekti į savo CRM.

## 1. Įvadas

Šiandien pamiršęs slaptažodį vartotojas negali patekti į paskyrą: yra tik `/login` ir `/signup`. Be to, programoje
nėra maršruto, kuris apdorotų nuorodą iš Supabase laiško. Ši funkcija prideda visą atkūrimo kelią:
užklausą → lietuvišką laišką → naujo slaptažodžio nustatymą → patekimą į `/deals`.

## 2. Tikslai

- G-1: Vartotojas, žinantis tik savo el. pašto adresą, per ≤ 2 minutes nusistato naują slaptažodį ir patenka į `/deals`.
- G-2: Užklausos puslapis niekaip neatskleidžia, ar el. pašto adresas užregistruotas (vienodas tekstas ir elgsena).
- G-3: Nuoroda veikia ir atidaryta kitoje naršyklėje ar įrenginyje, nei buvo pateikta užklausa.
- G-4: `npm run build`, `npm run lint`, `npx tsc --noEmit`, `npx vitest run`, `npm run test:e2e` praeina.

## 3. User stories

- US-1: Kaip pamiršęs slaptažodį vartotojas, noriu prisijungimo puslapyje rasti nuorodą „Pamiršote slaptažodį?“,
  kad nereikėtų kurti naujos paskyros.
- US-2: Kaip vartotojas, noriu gauti lietuvišką laišką su nuoroda, kad suprasčiau, ką daryti.
- US-3: Kaip vartotojas, noriu įvesti naują slaptažodį du kartus, kad neužsirašyčiau jo su klaida.
- US-4: Kaip vartotojas, išsaugojęs naują slaptažodį, noriu iškart patekti į programą be pakartotinio prisijungimo.
- US-5: Kaip paskyros savininkas, noriu, kad pašalinis negalėtų per šią formą sužinoti, ar aš naudojuosi CRM.

## 4. Funkciniai reikalavimai

### FR-1: Nuoroda prisijungimo puslapyje

- `app/(auth)/login/page.tsx`: po formos (arba šalia slaptažodžio lauko) nuoroda „Pamiršote slaptažodį?“ → `/forgot-password`.
- `AuthForm` (`app/(auth)/auth-form.tsx`) bendro elgesio nekeisti; registracijos puslapyje nuorodos nėra.

### FR-2: Užklausos puslapis `/forgot-password`

- Naujas puslapis `app/(auth)/forgot-password/page.tsx` + forma (naujas klientinis komponentas, pvz.
  `app/(auth)/forgot-password/forgot-password-form.tsx`) su vienu lauku „El. paštas“ ir mygtuku „Siųsti nuorodą“
  (laukiant - „Siunčiama…“), nuoroda atgal „Grįžti į prisijungimą“ → `/login`.
- Viešas puslapis: įrašyti į `PUBLIC_PATHS` (`lib/auth/routes.ts`). Prisijungęs vartotojas nukreipiamas į `/deals`
  (kaip ir iš `/login`).
- Server Action `requestPasswordReset` (`app/(auth)/actions.ts`): validacija tik el. paštui (zod; tie patys tekstai
  kaip `authSchema`: „Įveskite el. pašto adresą.“, `EMAIL_INVALID`), tada `supabase.auth.resetPasswordForEmail(email)`.
  `redirectTo` neperduodamas: nuorodą sudaro laiško šablonas (FR-5) iš Supabase `site_url`, ne iš užklausos antraščių.
- **Vienodas atsakymas (G-2):** sėkmės atveju IR kai adreso nėra, rodoma `message`:
  „Jei šiuo adresu yra paskyra, išsiuntėme laišką slaptažodžiui atkurti. Patikrinkite el. paštą.“
- Klaidos: validacijos klaida - raudonai (lauko tekstas). Supabase `over_email_send_rate_limit` (dažnio riba) →
  **tas pats neutralus `message`** kaip sėkmės atveju: riba taikoma tik egzistuojančiam adresui, todėl atskiras
  tekstas išduotų paskyrą (G-2). Kita Supabase klaida (tinklas, serveris) → bendras `GENERIC`
  („Įvyko klaida. Bandykite dar kartą.“) - ji nepriklauso nuo to, ar paskyra yra.
- Jei URL turi `?expired=1` (iš FR-3), puslapio viršuje rodoma: „Nuoroda nebegalioja arba jau panaudota. Paprašykite naujos.“

### FR-3: Nuorodos apdorojimas `/auth/confirm`

- Naujas Route Handler `app/auth/confirm/route.ts` (GET), ne `(auth)` grupėje (be išdėstymo).
- Priima tik `token_hash` ir `type=recovery`. Kviečia `supabase.auth.verifyOtp({ type: "recovery", token_hash })`
  per `lib/supabase/server.ts` `createClient()` (sesijos slapukai įrašomi atsakyme).
- Sėkmė → `redirect("/reset-password")`. Trūksta parametrų, kitas `type` ar `verifyOtp` klaida →
  `redirect("/forgot-password?expired=1")`.
- **Jokio `next` parametro:** tikslai fiksuoti (atviro nukreipimo rizika pašalinama iš esmės).
- Maršrutas pasiekiamas ir prisijungusiam, ir neprisijungusiam: `lib/auth/routes.ts` papildomas trečia kategorija
  (pvz. `OPEN_PATHS = ["/auth/confirm"]`), kuriai `authRedirectTarget()` visada grąžina `null`.
  Prisijungusio vartotojo sesija pakeičiama nuorodos savininko sesija (Supabase elgsena).

### FR-4: Naujo slaptažodžio puslapis `/reset-password`

- Naujas puslapis `app/(auth)/reset-password/page.tsx` + forma: laukai „Naujas slaptažodis“ ir „Pakartokite slaptažodį“
  (`autoComplete="new-password"`), mygtukas „Išsaugoti slaptažodį“ (laukiant - „Saugoma…“).
- **Reikalauja sesijos** (ją sukuria FR-3): `/reset-password` NEĮRAŠOMAS į `PUBLIC_PATHS` (kitaip proxy prisijungusį
  nukreiptų į `/deals`). Neprisijungęs → proxy nukreipia į `/login`. Puslapis papildomai tikrina `getClaims()` serveryje
  (kaip `app/(app)/layout.tsx`), nes `(auth)` išdėstymas to nedaro.
- Server Action `updatePassword` (`app/(auth)/actions.ts`): pirmiausia `requireUser()` (AGENTS.md 2.4 taisyklė);
  zod: slaptažodis ≥ 6 simboliai (tas pats tekstas kaip `authSchema`), abu laukai sutampa - kitaip
  „Slaptažodžiai nesutampa.“; tada `supabase.auth.updateUser({ password })`.
- Klaidos (`lib/auth/errors.ts` papildomas): `same_password` → „Naujas slaptažodis turi skirtis nuo senojo.“;
  `weak_password` → esamas `SHORT_PASSWORD`; kita → `GENERIC`.
- Sėkmė → `redirect("/deals?notice=password-changed")`.
- Sesijos nebėra (pvz. baigėsi, kol vartotojas pildė formą): `requireUser()` meta išimtį - veiksmas ją pagauna ir
  daro `redirect("/forgot-password?expired=1")`, o ne rodo bendrą klaidos puslapį. `updateUser` tada nekviečiamas.
- Puslapį gali atidaryti ir įprastai prisijungęs vartotojas (įvedęs adresą ranka) - tai leidžiama ir nekenksminga
  (`secure_password_change` išjungtas). Nuorodos į jį meniu nėra (žr. Non-goals).

### FR-5: Pranešimas „Slaptažodis pakeistas.“ `/deals` puslapyje

- Mažas klientinis komponentas (naujas failas, pvz. `components/app/notice-toast.tsx`) `app/(app)/layout.tsx` viduje: perskaito
  `notice` URL parametrą, rodo `toast.success` iš **fiksuoto žemėlapio** (`password-changed` → „Slaptažodis pakeistas.“;
  nežinomas raktas → nieko) ir pašalina parametrą iš URL (`router.replace`), kad perkrovus neberodytų.
- Vartotojo tekstas iš URL niekada nerodomas tiesiogiai.

### FR-6: Lietuviškas atkūrimo laiškas

- Naujas failas `supabase/templates/recovery.html`; `supabase/config.jsonc` `auth.email.template.recovery`:
  `subject` „Slaptažodžio atkūrimas – Mini CRM“, `content_path` - kelias į naująjį šablono failą.
- Turinys: trumpas LT tekstas („Gavome prašymą atkurti jūsų Mini CRM slaptažodį…“, „Jei to neprašėte, šį laišką
  galite ignoruoti.“, galiojimo trukmė - 1 val. pagal `otp_expiry`) ir mygtukas-nuoroda
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`.
- Lokaliai pakeitimas įsigalioja po `npx supabase stop` + `npx supabase start` (duomenys išlieka; `db reset` nereikia).
- `supabase/config.jsonc` `auth.rate_limit.email_sent` dabar `2` per valandą. Jei lokalūs E2E pakartotinai atsitrenkia
  į šią ribą, ją **tik lokaliai** padidinti (pvz. iki 100) tame pačiame perkrovime; produkcijos tai neliečia.
- 👤 **Produkcija:** tą patį HTML ir antraštę vartotojas įklijuoja Supabase valdymo puslapyje
  (Authentication → Email Templates → Reset Password). Instrukcija su tiksliu tekstu - `docs/` faile arba ataskaitoje
  vartotojui. Be šio žingsnio produkcijoje laiškas ateis angliškas, su numatyta nuoroda, kurios FR-3 neapdoroja.

## 5. Non-Goals

- Slaptažodžio keitimas prisijungus (nustatymų puslapis, nuoroda meniu).
- Savo SMTP tiekėjas (Resend ir pan.) - lieka įmontuotas Supabase paštas (žr. Open Questions).
- Atkūrimas 6 skaitmenų kodu; atkūrimas SMS; CAPTCHA.
- Prievartinis slaptažodžio keitimas prieš leidžiant naudotis programa po nuorodos paspaudimo (atkūrimo sesija yra
  pilnavertė Supabase sesija; vartotojas gali išeiti iš `/reset-password` nepakeitęs slaptažodžio).
- Registracijos patvirtinimo laiško (`confirmation` šablono) keitimas ar jo nukreipimas per `/auth/confirm`.
- Kitų sesijų atjungimas pakeitus slaptažodį.

## 6. Design Considerations

- Puslapiai `(auth)` grupėje, ta pati `Card` struktūra kaip `/login` (`CardTitle` + `CardDescription`):
  - `/forgot-password`: „Slaptažodžio atkūrimas“ / „Įveskite el. pašto adresą. Atsiųsime nuorodą naujam slaptažodžiui nustatyti.“
  - `/reset-password`: „Naujas slaptažodis“ / „Įveskite naują slaptažodį. Jis turi būti bent 6 simbolių ilgio.“
- Komponentai: `components/ui/button.tsx`, `components/ui/input.tsx`, `components/ui/label.tsx`, `components/ui/card.tsx`; pranešimai `role="alert"` (klaida) ir `role="status"`
  (informacija), kaip `AuthForm`. Forma `noValidate` (naršyklės pranešimai būtų angliški).
- Tekstai - pilni sakiniai su tašku (AGENTS.md 2.5). Puslapių `metadata.title`: „Slaptažodžio atkūrimas | Mini CRM“,
  „Naujas slaptažodis | Mini CRM“.
- Sėkmingai išsiuntus užklausą forma lieka (galima siųsti dar kartą), rodomas neutralus `message`.

## 7. Technical Considerations

- Stack: Next.js 16.2 (App Router, Server Actions, Route Handlers; prieš rašant - `node_modules/next/dist/docs/`),
  `@supabase/ssr` 0.12, `@supabase/supabase-js` 2.120. Supabase Auth API patikrinta per Context7 (2026-12-16):
  `resetPasswordForEmail`, `verifyOtp({ type, token_hash })`, `updateUser({ password })`, šablono kintamieji
  `{{ .SiteURL }}`, `{{ .TokenHash }}`.
- **Kodėl `token_hash`, ne PKCE `?code=`:** PKCE nuoroda veikia tik toje naršyklėje, kurioje pateikta užklausa
  (slapuke laikomas patikros raktas). `token_hash` veikia bet kur (G-3), bet reikalauja keisti laiško šabloną (FR-6).
- Duomenų bazė nekeičiama: nėra migracijų, RLS nekeičiama, `database.types.ts` neperkuriamas.
- Proxy: `lib/auth/routes.ts` - `PUBLIC_PATHS` += `/forgot-password`; nauja „visada atvira“ kategorija `/auth/confirm`;
  `/reset-password` lieka saugomas. `isPublic()` naudoja `startsWith(path + "/")` - naujų kelių prefiksai neturi
  sutapti su esamais.
- `site_url` lokaliai `http://127.0.0.1:3000`; E2E bazinis adresas gali būti `localhost:3000` ar `:3100`.
  E2E testas laiško nuorodoje pakeičia adreso pradžią į `baseURL` (token galioja nepriklausomai nuo domeno),
  kitaip slapukai atsidurtų kitame domene.
- E2E laiškas skaitomas iš Mailpit API (`http://127.0.0.1:54324/api/v1/...`). CI Supabase paleidžiamas `-x mailpit`
  (`.github/workflows/ci.yml` 105, 145 eil.), todėl visas laiško scenarijus CI'e praleidžiamas (`test.skip`, kai Mailpit
  nepasiekiamas), o `/forgot-password` neutralaus pranešimo ir `/auth/confirm` blogos nuorodos testai veikia ir CI'e.
- Sinchronizacija (no drift): `supabase/config.jsonc` (šablonas) ↔ produkcijos šablonas Supabase valdymo puslapyje
  (rankinis 👤 žingsnis, FR-6); `AGENTS.md` 2.4 (nauji viešieji / atviri keliai); `wiki/concepts/zinomos-problemos.md`
  (šablonas produkcijoje). Lockfile nesikeičia (naujų priklausomybių nėra).
- Failų dydis: `app/(auth)/actions.ts` dabar 49 eil. + 2 veiksmai - telpa į 300 LOC; funkcijos ≤ 50 LOC.

## 8. Orchestration Hints

### MCP Servers Needed

- context7: Next.js 16 Route Handler / `redirect` / `useSearchParams` API; Supabase Auth metodai (jau patikrinta).
- playwright: E2E viso atkūrimo kelio patikra ir ekrano nuotraukos ataskaitai.
- supabase: nereikia (DB nekeičiama).

### Guards Required

- `db-migration-guard`: NO (migracijų nėra).
- `language-guard`: YES (nauji LT UI tekstai ir LT laiško šablonas).
- `file-size-guard`: YES (`app/(auth)/actions.ts`, `lib/auth/routes.ts`, `lib/auth/errors.ts` auga).
- `security-guard`: YES (auth kodas, proxy kelių sąrašai, nauja viešai pasiekiama API vieta).
- `risk-assessor`: YES (prisijungimo kritinis kelias).
- `payment-guard`: NO. `email-guard`: YES, lengva patikra (laiško siuntimas per Supabase; jokių raktų kode).

### Suggested Agents

- `ponas-obuolys:security-reviewer`: atviras nukreipimas, paskyrų atskleidimas, sesijos apdorojimas `/auth/confirm`.
- `ponas-obuolys:test-quality-guardian`: ar testai tikrai tikrina vienodą atsakymą ir proxy kategorijas.
- `ponas-obuolys:completion-auditor`: prieš pranešant „baigta“.

### Suggested Skills

- `ponas-obuolys:test-driven-development`: testai pirma (`routes`, `errors`, veiksmai, validacija).
- `ponas-obuolys:po-lang-review`: UI ir laiško tekstai.
- `ponas-obuolys:po-report`: ataskaita vartotojui su produkcijos šablono instrukcija.

### Critical Paths Affected

- [x] Authentication / role-based access
- [ ] Access control rules (RLS) - nekeičiama
- [ ] Core domain state + calculation logic
- [ ] Document / report generation
- [ ] Data migrations
- [x] Serverless / backend functions (Route Handler `/auth/confirm`, Server Actions)

## 9. Risk Assessment

### Critical Paths Affected

- [x] Authentication / role-based access - proxy kelių kategorijos, nauja sesijos kūrimo vieta.
- [ ] Access control rules (RLS) - nekeičiama; duomenų izoliacija toliau remiasi RLS.
- [ ] Core domain state + calculation logic
- [ ] Document / report generation
- [ ] Data migrations (irreversible)
- [x] Serverless / backend functions

### Risk Analysis Per Requirement

| FR # | Risk Level | What Could Break                                                                                                                                                                                                                       | Mitigation                                                                                                                                                                                                                         |
| ---- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-1 | LOW        | Nuoroda sulaužo `/login` išdėstymą ar esamus E2E selektorius                                                                                                                                                                           | `AuthForm` nekeičiamas; esami `tests/e2e/auth.spec.ts` turi likti žali                                                                                                                                                             |
| FR-2 | MED        | Skirtingas tekstas/klaida, kai paskyros nėra → paskyrų atskleidimas; `/forgot-password` neįtrauktas į viešus → neprisijungęs nepatenka                                                                                                 | Vienetinis testas: `resetPasswordForEmail` sėkmė ir „nėra vartotojo“ duoda identišką `AuthState`; `tests/lib/auth-routes.test.ts` papildymas                                                                                       |
| FR-3 | HIGH       | Atviras nukreipimas; proxy nukreipia prisijungusį iš `/auth/confirm` prieš `verifyOtp`; `/auth/confirm` patenka į `PUBLIC_PATHS` ir prisijungęs nukreipiamas į `/deals` neapdorojus nuorodos; slapukai neįrašomi į nukreipimo atsakymą | Tik fiksuoti tikslai, be `next`; atskira „atvira“ kategorija su testu (prisijungęs ir neprisijungęs → `null`); vienetiniai testai `verifyOtp` sėkmei/klaidai/blogam `type`; E2E per Mailpit patvirtina, kad po nuorodos sesija yra |
| FR-4 | HIGH       | `/reset-password` įtrauktas į `PUBLIC_PATHS` → atkūrimo sesija iškart nukreipiama į `/deals`, slaptažodžio pakeisti neįmanoma; veiksmas be `requireUser()`                                                                             | Testas: `authRedirectTarget("/reset-password", true) === null`, `(…, false) === "/login"`; `updatePassword` testas „be vartotojo → klaida, `updateUser` nekviečiamas“                                                              |
| FR-5 | LOW        | URL tekstas parodomas tiesiogiai (XSS/klaidinantys pranešimai); toast kartojasi perkrovus                                                                                                                                              | Fiksuotas žemėlapis; nežinomas raktas ignoruojamas; parametras šalinamas                                                                                                                                                           |
| FR-6 | MED        | Produkcijoje šablonas nepakeistas → angliškas laiškas su nuoroda, kurios `/auth/confirm` nepriima (vartotojas mato „nuoroda nebegalioja“); `site_url` neteisingas → nuoroda į `localhost`                                              | 👤 žingsnis su tiksliu tekstu ataskaitoje ir `wiki` spąstuose; po diegimo rankinė patikra su tikru laišku                                                                                                                          |

### Assumptions to Verify Before Implementation

- „`resetPasswordForEmail` neegzistuojančiam adresui grąžina be klaidos“ → VERIFY lokaliai (Mailpit) ir su Context7.
  Jei grąžina klaidą - veiksmas ją vis tiek paverčia tuo pačiu `message` (G-2).
- „`verifyOtp` per `@supabase/ssr` serverio klientą Route Handler'yje įrašo sesijos slapukus į `redirect()` atsakymą“
  → VERIFY E2E (po nuorodos `/reset-password` atsidaro, ne `/login`).
- „Supabase CLI 3.x `config.jsonc` priima `auth.email.template.recovery` su `content_path`“ → VERIFY `npx supabase start`
  ir Mailpit laiško turiniu.
- „`same_password` klaidos kodas grąžinamas `updateUser`“ → VERIFY lokaliai; jei kodo nėra - lieka `GENERIC`.
- „`useSearchParams` kliento komponente `app/(app)/layout.tsx` nesugadina statinio/dinaminio atvaizdavimo build'e“
  → VERIFY Next.js 16 dokumentacija (`Suspense` riba) ir `npm run build`.

### Safe Execution Order

1. `lib/auth/errors.ts` + validacijos schemos (gryna logika, testai pirma) - LOW.
2. `lib/auth/routes.ts` kategorijos + `tests/lib/auth-routes.test.ts` - HIGH, bet izoliuota ir pilnai testuojama.
3. FR-6 šablonas lokaliai (`supabase/config.jsonc` ir naujas šablono failas), Supabase perkrovimas.
4. FR-2 `/forgot-password` + `requestPasswordReset` + FR-1 nuoroda.
5. FR-3 `/auth/confirm`.
6. FR-4 `/reset-password` + `updatePassword`; FR-5 pranešimas.
7. E2E (Mailpit), patikros, `AGENTS.md`/wiki, ataskaita su 👤 produkcijos instrukcija.

## 10. Success Metrics

- E2E lokaliai: užklausa → laiškas Mailpit'e (lietuviškas, su `/auth/confirm` nuoroda) → naujas slaptažodis →
  `/deals` su „Slaptažodis pakeistas.“ → atsijungus prisijungiama nauju slaptažodžiu, senu - ne.
- E2E: neegzistuojantis adresas rodo tą patį pranešimą kaip egzistuojantis.
- E2E: `/auth/confirm?token_hash=blogas&type=recovery` → `/forgot-password?expired=1` su pranešimu.
- Vienetinių testų padengimas paveiktiems failams ≥ 80 %.
- Produkcijoje (👤) gautas lietuviškas laiškas, nuoroda atidaro `/reset-password` Vercel adresu.

## 11. Open Questions

- 👤 Produkcijos Supabase: įklijuoti LT „Reset Password“ šabloną ir patikrinti Site URL / Redirect URLs (Vercel adresas).
  Kada ir kas tai padarys - vartotojas po įgyvendinimo.
- Įmontuotas Supabase paštas siunčia tik kelis laiškus per valandą. Ar ir kada reikės savo SMTP tiekėjo - vėliau,
  kai bus daugiau vartotojų.
- Vercel peržiūros (preview) diegimuose `{{ .SiteURL }}` rodys į produkcijos adresą - atkūrimas ten testuojamas tik
  produkcijoje. Priimtina, nebent vartotojas nori kitaip.
