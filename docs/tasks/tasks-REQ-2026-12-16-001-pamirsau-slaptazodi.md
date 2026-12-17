# Užduotys: REQ-2026-12-16-001 Pamiršau slaptažodį

> PRD: `docs/requirements/REQ-2026-12-16-001-pamirsau-slaptazodi.md`
> Discovery: `docs/requirements/brainstorms/BRAINSTORM-2026-12-16-pamirsau-slaptazodi.md`
> Wiki: `wiki/concepts/slaptazodzio-atkurimas.md`, `wiki/concepts/mini-crm.md`

## Relevant Files

- `lib/auth/routes.ts` - viešų / saugomų / visada atvirų kelių kategorijos (proxy nukreipimai)
- `lib/auth/errors.ts` - Supabase klaidų kodai → LT tekstai
- `lib/validation/auth.ts` - zod schemos (`authSchema`; naujos: el. paštas atskirai, naujas slaptažodis su pakartojimu)
- `lib/validation/fields.ts` - bendras `EMAIL_INVALID`
- `app/(auth)/actions.ts` - Server Actions (`signIn`, `signUp`, `signOut`; nauji `requestPasswordReset`, `updatePassword`)
- `app/(auth)/login/page.tsx` - nuoroda „Pamiršote slaptažodį?“
- `app/(auth)/forgot-password/page.tsx`, `forgot-password-form.tsx` - naujas užklausos puslapis
- `app/(auth)/reset-password/page.tsx`, `reset-password-form.tsx` - naujas slaptažodžio puslapis
- `app/(auth)/auth/confirm/page.tsx`, `confirm-form.tsx` - laiško nuorodos puslapis su mygtuku „Tęsti“ (4.5-4.7; buvęs `app/auth/confirm/route.ts` pašalintas)
- `components/app/notice-toast.tsx` - naujas: fiksuotų pranešimų toast pagal `?notice=`
- `app/(app)/layout.tsx` - įjungiamas `NoticeToast`
- `lib/auth/require-user.ts` - `requireUser()` (meta išimtį be sesijos)
- `lib/supabase/server.ts` - `createClient()` serveriui
- `supabase/config.jsonc` - `auth.email.template.recovery`, `auth.rate_limit.email_sent`
- `supabase/templates/recovery.html` - naujas LT laiško šablonas
- `tests/lib/auth-routes.test.ts`, `tests/lib/auth-errors.test.ts`, `tests/lib/auth-validation.test.ts`,
  `tests/lib/auth-actions.test.ts` - esami testai, papildomi
- `tests/app/auth-confirm-page.test.tsx`, `tests/components/notice-toast.test.tsx` - nauji testai
- `tests/e2e/password-reset.spec.ts` - naujas E2E (Mailpit)
- `AGENTS.md` (2.4), `wiki/concepts/zinomos-problemos.md`, `docs/DECISIONS.md` - dokumentacija

### Notes

- Testai: `tests/` kataloge (projekto konvencija, ne šalia kodo). `npx vitest run [kelias]` - vienas failas.
- Padengimas ≥ 80 % paveiktiems failams: `npx vitest run --coverage`.
- E2E: `npm run test:e2e` (produkcinis build'as); prieš tai patikrinti `ss -ltnp | grep 3000` (žr. wiki spąstus).
- Next.js 16: prieš rašant Route Handler / `useSearchParams` kodą skaityti `node_modules/next/dist/docs/`.
- Lokalus Supabase perkrovimas: `npx supabase stop` + `npx supabase start` (leidžiama; `db reset` - ne).

## Definition of Done, Baseline (taikoma visiems parent task'ams)

Šie kriterijai galioja KIEKVIENAM parent task'ui automatiškai. Parent task NEGALI būti pažymėtas `[x]` kol VISI baseline punktai praeina + parent-specific `_DoD_` punktai praeina.

**Tai taisyklių sąrašas, ne darbų sąrašas, todėl varnelių čia nėra ir jų dėti nereikia.** Rezultatas užrašomas prie kiekvieno parent task'o atskira eilute: `- DoD Phase A: pass (<laikas>, atspaudas <12 simbolių>)` ir, kai taikoma, `- DoD Phase B: <verdiktas>`.

**Punktų vykdymo tvarka SVARBI** (DoD Gate protokolas ją enforce'ina) ir priklauso nuo parent task'o `_Risk_` žymos:

1. Pirma, Phase A: Verifiable preconditions; vykdomi KIEKVIENAM parent task'ui.
2. Tada, Phase B - TIK kai `_Risk_` ∈ {`medium`, `high`}: `/codex:adversarial-review` (critical/high findings = 0) -> `completion-auditor`. `low` rizikos task'ams Phase B žymimas `[~] SKIPPED (low risk)`.
3. Galiausiai, Phase C: wiki update VIENĄ kartą feature lygiu, kai VISI parent task'ai baigti.

### Phase A, Verifiable preconditions

#### Build & static

Pirmus tris punktus ir testų paleidimą atlieka `po-verify.sh run`; rezultatas įrašomas į `.git/po-evidence.json`.

- `npm run lint` praeina (0 errors, 0 warnings)
- `npx tsc --noEmit` praeina
- `npm run build` užbaigiamas be klaidų
- Jokių naujų warning'ų paveiktuose failuose

#### Tests & coverage

- `npx vitest run` - visi nauji + esami testai praeina
- Coverage >= 80 paveiktiems failams (`npx vitest run --coverage`)
- Kritiniam flow'ui yra E2E testas (`npm run test:e2e`, Playwright chromium)

#### Code constraints

- Joks naujas/keistas failas neviršija 300 LOC, funkcija - 50 LOC, komponentas - 250 LOC
- Jokio `TODO` / `FIXME` / `throw "not implemented"` naujame ar keistame code'e
- Jokio mock / stub real code path'e (test fixture'ai test failuose OK)

#### Domain checks (be auditor/wiki)

- UI tekstas lietuviškas, pilni sakiniai su tašku (`language-guard` praeina)
- DB schema nekeičiama - `npm run db:types` nereikalingas; jei vis dėlto keistųsi, tipai perkuriami
- No drift: `supabase/config.jsonc` šablonas ↔ produkcijos šablono instrukcija (6 užd.); `AGENTS.md` 2.4 atitinka
  `lib/auth/routes.ts` kategorijas; lockfile nesikeičia (naujų priklausomybių nėra)

### Phase B, Adversarial review + auditor verdict (tik kai Phase A 100% green IR `_Risk_` ∈ {medium, high})

- `/codex:adversarial-review` paleistas su parent task'o diff; **critical/high findings = 0** (re-run iki 0, fix'inant
  bug'us, NE silpninant test'us; nuo antro rato likus tik naujiems retiems atvejams - `[~] STOPPED (rare edge cases)`)
- `completion-auditor` verdict = `GO` arba `CONDITIONAL-GO`; kviečiamas TIK po adversarial review critical/high = 0
- Auditorius pats perskaito `.git/po-evidence.json` ir palygina kodo atspaudą; be šviežio žalio įrodymo - `BLOCK`

### Phase C, Feature-Level Wiki Sync (VIENĄ kartą, kai VISI parent task'ai baigti)

- `/po-wiki-update tasks-REQ-2026-12-16-001-pamirsau-slaptazodi` paleistas
- `wiki/log.md` įrašas pridėtas ir verified

## Tasks

- [x] **1 Bendros taisyklės: klaidų tekstai, validacija, kelių kategorijos (FR-2, FR-3, FR-4)** [BLOCKS: 3, 4, 5]
  - **Orchestration**:
    - _Risk_: high: `lib/auth/routes.ts` valdo visus proxy nukreipimus; klaida užrakina `/reset-password` arba atveria saugomus puslapius
    - _Model_: opus: high rizika, prisijungimo kritinis kelias
    - _MCP_:
      - context7 (`query-docs` - Supabase Auth klaidų kodai `same_password`, `over_email_send_rate_limit`)
    - _Agents_:
      - `ponas-obuolys:test-quality-guardian` (ar testai tikrina abi kelių kryptis: prisijungęs ir neprisijungęs)
    - _Guards_:
      - `security-guard` (POST - kelių kategorijos, jokio vartotojo įvesto nukreipimo)
      - `language-guard` (POST - nauji LT tekstai)
      - `test-quality-guardian` (POST - testų prasmingumas)
    - _Skills_:
      - `ponas-obuolys:karpathy-principles`
      - `ponas-obuolys:test-driven-development`
    - _Verify_:
      - `npx vitest run tests/lib/auth-routes.test.ts tests/lib/auth-errors.test.ts tests/lib/auth-validation.test.ts` - žali
    - _DoD_ (Phase A priedai, virš baseline'o):
      - [x] `authRedirectTarget("/reset-password", true) === null` ir `("/reset-password", false) === "/login"`
      - [x] `authRedirectTarget("/auth/confirm", true|false) === null`; `/forgot-password` elgiasi kaip `/login`
      - [x] Esami `auth-routes.test.ts` atvejai nepakeisti ir žali
  - DoD Phase A: pass (2026-12-16T11:42:54Z, atspaudas 87363fcd6f50); padengimas 100 % (routes, errors, validation/auth); guards: security-guard OK, language-guard OK, test-quality-guardian PASS
  - DoD Phase B: GO (B.1 Codex adversarial-review: approve, 0 radinių; B.2 completion-auditor: GO)
  - [x] 1.1 Testai pirma: `tests/lib/auth-routes.test.ts` - `/forgot-password` (viešas), `/auth/confirm` (visada atviras, abi būsenos), `/reset-password` (saugomas, prisijungusiam `null`) [BLOCKS: 1.2]
  - [x] 1.2 `lib/auth/routes.ts` 2 eil.: `PUBLIC_PATHS` += `"/forgot-password"`; nauja `OPEN_PATHS = ["/auth/confirm"]`, kuriai `authRedirectTarget()` (12-16 eil.) pirmiausia grąžina `null`; `/reset-password` NEįtraukti; eksportuoti `FORGOT_PASSWORD_PATH`, `RESET_PASSWORD_PATH`
  - [x] 1.3 Testai pirma: `tests/lib/auth-errors.test.ts` - `same_password` → „Naujas slaptažodis turi skirtis nuo senojo.“ [BLOCKS: 1.4]
  - [x] 1.4 `lib/auth/errors.ts` 8-14 eil.: `BY_CODE` += `same_password`; eksportuoti `GENERIC` (reikės `requestPasswordReset`)
  - [x] 1.5 Testai pirma: `tests/lib/auth-validation.test.ts` - `emailSchema` (tušias, blogas, apkarpomas) ir `newPasswordSchema` (< 6 simbolių; nesutampa → „Slaptažodžiai nesutampa.“; sutampa → ok) [BLOCKS: 1.6]
  - [x] 1.6 `lib/validation/auth.ts`: iškelti el. pašto lauką į `emailSchema` (`authSchema` jį naudoja - elgsena nekinta); naujas `newPasswordSchema` (`password`, `confirmPassword`, `.refine` su klaida ant `confirmPassword`)

- [x] **2 Lietuviškas laiškas lokaliai (FR-6)** [BLOCKS: 6]
  - **Orchestration**:
    - _Risk_: low: tik lokali Supabase konfigūracija ir HTML šablonas; DB ir kodas nekeičiami
    - _Model_: sonnet: aiškūs failai, šablonas aprašytas PRD
    - _MCP_:
      - context7 (`query-docs` - Supabase CLI `auth.email.template.recovery`, `{{ .TokenHash }}`)
    - _Agents_:
      - (nėra)
    - _Guards_:
      - `language-guard` (POST - laiško tekstas)
      - `email-guard` (POST - jokių raktų, nuoroda tik į `{{ .SiteURL }}`)
    - _Skills_:
      - `ponas-obuolys:karpathy-principles`
    - _Verify_:
      - `npx supabase stop && npx supabase start` - paleidžiama be klaidų
      - Mailpit (`http://127.0.0.1:54324`) - po rankinės užklausos laiškas lietuviškas, nuoroda `…/auth/confirm?token_hash=…&type=recovery`
    - _DoD_ (Phase A priedai, virš baseline'o):
      - [x] Laiškas Mailpit'e: antraštė „Slaptažodžio atkūrimas – Mini CRM“, nuorodoje `token_hash` ir `type=recovery`
  - Vykdė: Sonnet pagalbininkas (2.1-2.2), peržiūrėjau `git diff`; 2.3 - `email_sent` paliktas `2`; 2.4 - `supabase stop/start` OK, laiškas patikrintas per Auth API `/recover` su laikinu vartotoju (ištrintas), nes `/forgot-password` dar nėra
  - DoD Phase A: pass (2026-12-16T11:50:52Z, atspaudas 688f4558dbba); guards: language-guard OK, email-guard PASS; rizikos grindys pakėlė `low` → `medium` (nekomituoti 1 užd. failai), todėl vykdomas ir Phase B
  - DoD Phase B: GO (B.1 Codex adversarial-review: approve, 0 radinių; B.2 completion-auditor: GO)
  - [x] 2.1 Naujas `supabase/templates/recovery.html`: LT tekstas (prašymas, „Jei to neprašėte, šį laišką galite ignoruoti.“, galioja 1 val.), mygtukas-nuoroda `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
  - [x] 2.2 `supabase/config.jsonc` 285-291 eil. vietoje: `"template": { "recovery": { "subject": "Slaptažodžio atkūrimas – Mini CRM", "content_path": "./supabase/templates/recovery.html" } }`
  - [x] 2.3 `supabase/config.jsonc` 231 eil.: `email_sent` palikti `2`; keisti (tik lokaliai, iki 100) TIK jei 6 užd. E2E atsitrenkia į ribą - tada įrašyti priežastį komentare
  - [x] 2.4 `npx supabase stop` + `npx supabase start`; patikrinti laišką Mailpit'e (rankinė užklausa per `/forgot-password` - po 3 užd., arba Studio „Send password recovery“)

- [x] **3 Puslapis „Slaptažodžio atkūrimas“ ir nuoroda prisijungime (FR-1, FR-2)** [DEPENDS: 1] [BLOCKS: 6]
  - **Orchestration**:
    - _Risk_: medium: paskyrų atskleidimo rizika (G-2) - atsakymas turi būti identiškas visais atvejais
    - _Model_: opus: saugumo reikalavimas dėl vienodo atsakymo
    - _MCP_:
      - context7 (`query-docs` - `resetPasswordForEmail` grąžinamos klaidos)
      - playwright (`browser_navigate`, `browser_snapshot` - puslapio patikra)
    - _Agents_:
      - `ponas-obuolys:security-reviewer` (paskyrų atskleidimas per tekstą, klaidas ar laiką)
    - _Guards_:
      - `security-guard` (POST)
      - `language-guard` (POST)
      - `file-size-guard` (POST - `app/(auth)/actions.ts` auga)
    - _Skills_:
      - `ponas-obuolys:karpathy-principles`
      - `ponas-obuolys:test-driven-development`
    - _Verify_:
      - `npx vitest run tests/lib/auth-actions.test.ts` - žalia
      - playwright - `/login` matoma nuoroda; `/forgot-password` su egzistuojančiu ir neegzistuojančiu adresu rodo tą patį tekstą
    - _DoD_ (Phase A priedai, virš baseline'o):
      - [x] Testas: sėkmė, `over_email_send_rate_limit` ir „nėra vartotojo“ grąžina identišką `AuthState`
      - [x] Testas: bloga įvestis → klaida, `resetPasswordForEmail` nekviečiamas; `redirectTo` neperduodamas
      - [x] Esami `tests/e2e/auth.spec.ts` žali
  - DoD Phase A: pass (2026-12-16T12:07:08Z, atspaudas 7ab4fc55cf79); `actions.ts` padengimas 100 %; puslapis ir forma be vienetinių testų (kaip esami `login/page.tsx`, `auth-form.tsx`) - dengia E2E `auth.spec.ts` 8/8; naršyklėje: egzistuojantis ir neegzistuojantis adresas rodo tą patį tekstą, laiškas tik egzistuojančiam
  - Guards: security-guard PASS, language-guard PASS, file-size-guard PASS; security-reviewer WARN: SEC-001 (low) pataisyta - `status 429` be kodo irgi neutralus (+ testas); SEC-002 (low, atsakymo trukmė) ir SEC-003 (medium, nėra CAPTCHA / per-IP ribos, prod `max_frequency`) - ne šio task'o apimtis, į ataskaitą (6.6) kaip sprendimas vartotojui; `npm audit`: `next` critical - buvęs prieš šį darbą, į ataskaitą
  - DoD Phase B: CONDITIONAL-GO (B.1 Codex: needs-attention, 1 MEDIUM „neapgaudytos išimtys“ - atmesta: `auth-js` tinklo klaidas grąžina kaip `{ error }` (`AuthRetryableFetchError`), critical/high = 0; B.2 completion-auditor: CONDITIONAL-GO - sąlygos: E2E po 429 pakeitimo pakartotas 8/8 ✓; SEC-002/SEC-003 į ataskaitą; `?expired=1` šaltinis atsiras 4 užd.)
  - [x] 3.1 Testai pirma: `tests/lib/auth-actions.test.ts` - `requestPasswordReset` (validacija; sėkmė; rate limit → tas pats `message`; kita klaida → `GENERIC`; kviečiama su apkarpytu el. paštu ir be `redirectTo`) [BLOCKS: 3.2]
  - [x] 3.2 `app/(auth)/actions.ts`: `requestPasswordReset(_prev, formData)` su `emailSchema`, `resetPasswordForEmail(email)`, konstanta `RESET_SENT`; komentaras, kodėl be `requireUser()` (kaip `signIn`)
  - [x] 3.3 Naujas `app/(auth)/forgot-password/forgot-password-form.tsx` (kliento; `useActionState`, `noValidate`, `role="alert"`/`role="status"`, „Siųsti nuorodą“/„Siunčiama…“, nuoroda „Grįžti į prisijungimą“)
  - [x] 3.4 Naujas `app/(auth)/forgot-password/page.tsx`: `Card` („Slaptažodžio atkūrimas“), `metadata.title`, `?expired=1` → „Nuoroda nebegalioja arba jau panaudota. Paprašykite naujos.“
  - [x] 3.5 `app/(auth)/login/page.tsx` 21-34 eil.: po `AuthForm` nuoroda „Pamiršote slaptažodį?“ → `/forgot-password` (`AuthForm` nekeičiamas)
  - [x] 3.6 Testai: `tests/e2e/auth.spec.ts` - nuoroda iš `/login` veda į `/forgot-password`; neegzistuojantis adresas rodo neutralų pranešimą; `?expired=1` rodo pranešimą

- [x] **4 Laiško nuorodos apdorojimas `/auth/confirm` (FR-3)** [DEPENDS: 1] [BLOCKS: 5, 6]
  - **Orchestration**:
    - _Risk_: high: nauja sesijos kūrimo vieta, atviro nukreipimo ir slapukų perdavimo rizika
    - _Model_: opus: high rizika, auth
    - _MCP_:
      - context7 (`query-docs` - Next.js 16 Route Handler `redirect`; Supabase `verifyOtp` su `@supabase/ssr`)
    - _Agents_:
      - `ponas-obuolys:security-reviewer` (open redirect, `type` apribojimas, slapukai)
    - _Guards_:
      - `security-guard` (PRE ir POST)
      - `risk-assessor` (PRE - proxy + nauja sesija)
    - _Skills_:
      - `ponas-obuolys:karpathy-principles`
      - `ponas-obuolys:test-driven-development`
    - _Verify_:
      - `npx vitest run tests/app/auth-confirm-page.test.tsx tests/lib/auth-actions.test.ts` - žali (pakeista po 4.5-4.6; buvęs `auth-confirm-route.test.ts` pašalintas)
      - `/auth/confirm` su blogu žetonu ar `type` → `/forgot-password?expired=1`; su geru - mygtukas „Tęsti“
    - _DoD_ (Phase A priedai, virš baseline'o):
      - [x] Testai: sėkmė → `/reset-password`; nėra `token_hash`; `type` ≠ `recovery`; `verifyOtp` klaida → `/forgot-password?expired=1`
      - [x] Kode nėra jokio iš URL imamo nukreipimo tikslo (`next`, `redirect_to`)
  - Praleista: PRE guards (`security-guard`, `risk-assessor`) paleisti PO įgyvendinimo, ne prieš - mano klaida; rezultatai žemiau
  - Tikra patikra (vietinis build + curl, nuoroda per admin `generate_link`, be laiško): galiojanti → 307 `/reset-password` + `Set-Cookie sb-127-auth-token` (prielaida „slapukai keliauja su `redirect()`“ PATVIRTINTA); panaudota / bloga / kitas `type` + `next=` → `/forgot-password?expired=1`; `/reset-password` neprisijungus → `/login`
  - DoD Phase A: pass (2026-12-16T12:19:54Z, atspaudas 1dbbed3e36c0); `route.ts` padengimas 100 %
  - Guards: security-guard PASS; risk-assessor MEDIUM (neblokuoja); security-reviewer BLOCKED tik dėl buvusio Next.js 16.2.4 (vartotojas jau nusprendė atnaujinti - „Vėlesni darbai“); kodo radiniai: SEC-001 medium (login CSRF per užpuoliko nuorodą), SEC-002 low (pašto skeneriai sunaudoja nuorodą), SEC-003 low (cache antraštės `server.ts`), SEC-004 low (proxy slapukų konfliktas - Codex patikrino Next kodą: route slapukai laimi, nerealus), SEC-005 low → 5 užd.
  - DoD Phase B.1: Codex approve, 0 radinių
  - SPRENDIMAS (vartotojas, 2026-12-16, SEC-001/SEC-002): nuoroda pati nieko neprijungia - `/auth/confirm` tampa puslapiu su mygtuku „Tęsti“, `verifyOtp` tik paspaudus (Server Action, POST); 5 užd. rodo paskyros el. paštą. Ankstesni 4 užd. Phase A / B.1 rezultatai pasenę - kartojama.
  - [x] 4.5 Testai pirma: `tests/lib/auth-actions.test.ts` - `confirmRecovery` (sėkmė → `/reset-password`; tuščias `token_hash` → `expired`, `verifyOtp` nekviečiamas; `verifyOtp` klaida → `expired`; `type` visada `recovery`); `tests/app/auth-confirm-page.test.tsx` - puslapis su blogais parametrais → `expired`, su gerais - forma, `verifyOtp` NEkviečiamas [BLOCKS: 4.6]
  - [x] 4.6 `app/auth/confirm/route.ts` → `app/(auth)/auth/confirm/page.tsx` (+ `confirm-form.tsx`, „Tęsti“/„Tikrinama…“) ir `confirmRecovery` `app/(auth)/actions.ts`; senas `route.ts` ir jo testas pašalinami
  - [x] 4.7 Tikra patikra: GET nesukuria sesijos; mygtukas → `/reset-password` su slapuku; panaudota nuoroda → `expired`
  - Tikra patikra 4.7 (build + curl + naršyklė): GET → 200 be `Set-Cookie` (skeneris nuorodos nesunaudoja); blogas `type` → `expired`; „Tęsti“ → `/reset-password` (proxy praleido = prisijungęs, `/deals` atsidaro); antras kartas → `expired`. Pastaba: jau prisijungęs su panaudota nuoroda nukeliauja į `/deals`, bet adreso juostoje lieka `/forgot-password?expired=1` (kosmetika, į ataskaitą)
  - Pakartotinė saugumo peržiūra (WARN, critical/high = 0): SEC-001 sumažintas iki „reikia, kad auka pati spaustų „Tęsti“ svetimoje nuorodoje“ (lieka medium; 5.7 el. paštas); SEC-003 `referrer: no-referrer` ir SEC-004 žetono formato tikrinimas (`isTokenHash`, leidžia `pkce_`) - padaryta su testais; SEC-002 `frame-ancestors` - į „Vėlesni darbai“
  - Tikra patikra su PKCE: programos siųstame laiške `token_hash=pkce_…` (serverio klientas naudoja PKCE); ta nuoroda kitoje „naršyklėje“ (127.0.0.1 vietoj localhost) + „Tęsti“ → `/reset-password`, `/deals` atsidaro (prisijungęs). Ankstesnė patikra buvo tik su ne-PKCE žetonu.
  - DoD Phase A (po pertvarkymo): pass (2026-12-16T12:51:06Z, atspaudas 1bbc7dfac1f8); padengimas 100 % eilučių (`confirm-form.tsx` šakos 50 % - „Tikrinama…“)
  - DoD Phase B: CONDITIONAL-GO (B.1 Codex: approve, 0 radinių; B.2 completion-auditor: CONDITIONAL-GO - sąlygos: 5.7 el. paštas uždaro SEC-001 likutį; `/reset-password` atsiras 5 užd.; kosmetinis adreso juostos neatitikimas - į ataskaitą)
  - [x] 4.1 Skaityti `node_modules/next/dist/docs/` (Route Handlers, `redirect` Route Handler'yje) [BLOCKS: 4.3]
  - [x] 4.2 (pakeista 4.5) Testai pirma: naujas `tests/app/auth-confirm-route.test.ts` (mock `@/lib/supabase/server`, `next/navigation` kaip `tests/lib/auth-actions.test.ts` 9-17 eil.) [BLOCKS: 4.3]
  - [x] 4.3 (pakeista 4.6, failas pašalintas) Naujas `app/auth/confirm/route.ts`: `GET` - `token_hash`, `type === "recovery"`, `verifyOtp({ type: "recovery", token_hash })`, `redirect(RESET_PASSWORD_PATH)` arba `redirect("/forgot-password?expired=1")`
  - [x] 4.4 Testai: rankinė patikra per proxy - `/auth/confirm` neprisijungusiam nenukreipiamas į `/login` (vienetinis jau 1.1; E2E 6 užd.)

- [x] **5 Puslapis „Naujas slaptažodis“ ir pranešimas „Slaptažodis pakeistas.“ (FR-4, FR-5)** [DEPENDS: 1, 4] [BLOCKS: 6]
  - **Orchestration**:
    - _Risk_: high: slaptažodžio keitimas; veiksmas turi tikrinti sesiją; toast negali rodyti URL teksto
    - _Model_: opus: high rizika, auth
    - _MCP_:
      - context7 (`query-docs` - Supabase `updateUser({ password })`; Next.js 16 `useSearchParams` + `Suspense`, `useRouter().replace`)
      - playwright (`browser_snapshot` - formos ir toast patikra)
    - _Agents_:
      - `ponas-obuolys:security-reviewer` (`requireUser()` pirmas, XSS per `notice`)
      - `ponas-obuolys:test-quality-guardian` (veiksmo ir toast testai)
    - _Guards_:
      - `security-guard` (POST)
      - `language-guard` (POST)
      - `file-size-guard` (POST - `app/(auth)/actions.ts`)
    - _Skills_:
      - `ponas-obuolys:karpathy-principles`
      - `ponas-obuolys:test-driven-development`
    - _Verify_:
      - `npx vitest run tests/lib/auth-actions.test.ts tests/components/notice-toast.test.tsx` - žali
      - `npm run build` - `useSearchParams` nesukelia build klaidos
    - _DoD_ (Phase A priedai, virš baseline'o):
      - [x] Testas: be sesijos → `redirect("/forgot-password?expired=1")`, `updateUser` nekviečiamas
      - [x] Testas: nesutampa / per trumpas / `same_password` → LT klaida; sėkmė → `/deals?notice=password-changed`
      - [x] Testas: `notice=password-changed` → „Slaptažodis pakeistas.“; nežinomas raktas → toast nerodomas
  - Tikra patikra (build + naršyklė + Mailpit): laiškas → „Tęsti“ → `/reset-password` rodo paskyros el. paštą; nesutampa → „Slaptažodžiai nesutampa.“; senas → „Naujas slaptažodis turi skirtis nuo senojo.“ (Supabase tikrai grąžina `same_password`); sėkmė → `/deals` su „Slaptažodis pakeistas.“, `?notice` dingsta; senu slaptažodžiu prisijungti nebegalima (400), nauju - galima; `/reset-password` neprisijungus → `/login`; esami E2E 13/13
  - Guards: security-guard PASS, language-guard PASS, file-size-guard PASS (`actions.ts` 124 eil.); security-reviewer WARN (critical/high = 0): SEC-002 low pataisyta - po pakeitimo kitos paskyros sesijos atjungiamos (`signOut({ scope: "others" })`, testas + tikra patikra: kito įrenginio raktas atmestas, dabartinė sesija lieka); SEC-001 medium (prisijungęs gali keisti slaptažodį be seno; Supabase numatyta) - sprendimas vartotojui, į ataskaitą; test-quality-guardian WARN → pataisyta: atskiras sesijos klientas testuose, `NoticeToast` tikrinamas maketo teste, formos klaidos rodymo testas
  - DoD Phase A: pass (2026-12-16T13:25:05Z, atspaudas d5d8d95663e3; pirmas rinkinys 13:14:56Z pasenęs po B.1 pataisos); padengimas 100 % (actions, reset-password page/form, notice-toast, layout)
  - DoD Phase B: GO (B.1 Codex: 1 ratas - 1 high „kitų sesijų atjungimo klaida nutylima“ → pataisyta: nepavykus rodomas įspėjimas „Slaptažodis pakeistas, bet kituose įrenginiuose paskyra gali likti prijungta.“ (`?notice=password-changed-sessions-kept`, testai); 2 ratas - approve, 0 radinių; B.2 completion-auditor: GO)
  - [x] 5.1 Testai pirma: `tests/lib/auth-actions.test.ts` - `updatePassword` (mock `@/lib/auth/require-user`) [BLOCKS: 5.2]
  - [x] 5.2 `app/(auth)/actions.ts`: `updatePassword(_prev, formData)` - `try { requireUser() } catch { redirect(expired) }` (`redirect` - UŽ `try` ribų, nes jis pats meta išimtį), `newPasswordSchema`, `updateUser({ password })`, `authErrorMessage`, `redirect("/deals?notice=password-changed")`; patikrinti failo dydį (< 300 LOC)
  - [x] 5.3 Naujas `app/(auth)/reset-password/reset-password-form.tsx` (laukai „Naujas slaptažodis“, „Pakartokite slaptažodį“, `autoComplete="new-password"`, „Išsaugoti slaptažodį“/„Saugoma…“)
  - [x] 5.4 Naujas `app/(auth)/reset-password/page.tsx`: `getClaims()` serveryje, be vartotojo `redirect(LOGIN_PATH)` (kaip `app/(app)/layout.tsx` 9-11 eil.); `Card` („Naujas slaptažodis“), `metadata.title`
  - [x] 5.5 Testai pirma: naujas `tests/components/notice-toast.test.tsx` (mock `sonner`, `next/navigation`) [BLOCKS: 5.6]
  - [x] 5.6 Naujas `components/app/notice-toast.tsx`: fiksuotas žemėlapis `{ "password-changed": "Slaptažodis pakeistas." }`, `toast.success`, `router.replace(pathname)`; įjungti `app/(app)/layout.tsx` 13-18 eil. (su `Suspense`, jei reikalauja Next.js 16)
  - [x] 5.7 `/reset-password` rodo „Keičiate paskyros {el. paštas} slaptažodį.“ (iš `getClaims()`; vartotojo sprendimas dėl SEC-001)

- [x] **6 Galutinė patikra, dokumentacija, ataskaita** [DEPENDS: 2, 3, 4, 5]
  - **Orchestration**:
    - _Risk_: medium: E2E su tikru laišku patvirtina visą kritinį kelią; dokumentacijos drift
    - _Model_: opus: integracija ir ataskaita vartotojui
    - _MCP_:
      - playwright (`browser_navigate`, `browser_take_screenshot` - ekrano nuotraukos ataskaitai)
    - _Agents_:
      - `ponas-obuolys:completion-auditor` (ar visas kelias veikia, ne tik dalys)
      - `ponas-obuolys:test-quality-guardian` (E2E prasmingumas)
    - _Guards_:
      - `language-guard` (POST - visa nauja UI ir laiškas)
      - `security-guard` (POST - galutinė auth peržiūra)
    - _Skills_:
      - `ponas-obuolys:po-lang-review`
      - `ponas-obuolys:po-report`
    - _Verify_:
      - `npm run test:e2e` - visi žali (lokaliai su Mailpit)
      - `bash ".../scripts/po-verify.sh" run` - lint, tsc, testai, build
    - _DoD_ (Phase A priedai, virš baseline'o):
      - [x] `tests/e2e/password-reset.spec.ts`: užklausa → laiškas Mailpit'e → nuoroda → naujas slaptažodis → `/deals` su „Slaptažodis pakeistas.“ → atsijungus prisijungia nauju, senu - ne
      - [x] Be Mailpit (CI) laiško scenarijus praleidžiamas su aiškia priežastimi, kiti testai vyksta
      - [x] Produkcijos šablono instrukcija vartotojui (tikslus HTML + antraštė + kur įklijuoti)
  - Patikra: E2E `password-reset.spec.ts` 2/2, kartota 4 kartus iš eilės; sustabdžius Mailpit konteinerį laiško testas praleistas su priežastimi, blogos nuorodos testas praėjo; visi E2E 15/15. `email_sent: 2` keisti nereikėjo (su Mailpit netaikomas). Ekrano nuotraukos ir 👤 produkcijos šablono instrukcija - `docs/reports/2026-12-16-pamirsau-slaptazodi.md`
  - Guards: language-guard WARN → pataisyti 2 kalbos netikslumai dokumentacijoje (`DECISIONS.md`, wiki); security-guard PASS; test-quality-guardian PASS (pritaikyta: `poll` klaidos tekstas, `type=recovery` tikrinimas, tikslus toast tekstas; kito įrenginio atjungimas E2E netikrinamas - prieigos raktas galioja iki valandos, patikrinta rankiniu būdu 5 užd.). `po-verify` „test.skip“ įspėjimas - pagrįstas (DoD reikalauja praleisti be Mailpit)
  - DoD Phase A: pass (2026-12-16T14:14:40Z, atspaudas d88449c41c42; ankstesnis 14:05:44Z pasenęs po B.1 pataisos)
  - DoD Phase B: CONDITIONAL-GO (B.1 Codex: 1 ratas 2 medium - 1 pataisyta, 1 pagrįstai atmesta; 2 ratas approve, 0 radinių; B.2 completion-auditor: CONDITIONAL-GO - sąlygos: pažymėti patvirtintas prielaidas ir task 6 [x] (padaryta); laiško E2E tik lokaliai, 👤 produkcijos šablonas, darbas neįkomituotas - nurodyta ataskaitoje)
  - B.1 Codex 1 ratas: needs-attention, 2 medium (critical/high = 0): (1) lokaliai neveikiant Mailpit testas tyliai praleidžiamas → pataisyta: praleidžiama tik kai `CI`, lokaliai krenta su aiškiu pranešimu (patikrinti visi 3 atvejai); (2) „produkcijoje reikia `/auth/confirm` įtraukti į Redirect URLs“ → atmesta: laiško nuoroda `{{ .SiteURL }}/auth/confirm?token_hash=…` veda tiesiai į programą, nepraeidama Supabase `/verify` nukreipimo, `redirectTo` nenaudojamas, todėl leidžiamų adresų sąrašas netikrinamas
  - [x] 6.1 Naujas `tests/e2e/password-reset.spec.ts`: Mailpit API (`http://127.0.0.1:54324/api/v1/messages`, `.../message/{id}`), nuorodos adreso pradžią pakeisti į `baseURL`; `test.skip`, kai Mailpit nepasiekiamas; laukti `toBeHidden` / URL pagal wiki spąstus
  - [x] 6.2 E2E: blogas `token_hash` → `/forgot-password?expired=1` (veikia ir CI)
  - [x] 6.3 `AGENTS.md` 2.4: viešos `/login`, `/signup`, `/forgot-password`; visada atviras `/auth/confirm`; `/reset-password` saugomas; laiško šablonas `supabase/templates/recovery.html`
  - [x] 6.4 `docs/DECISIONS.md`: `token_hash` vietoj PKCE ir vienodas atsakymas (su priežastimis)
  - [x] 6.5 `wiki/concepts/zinomos-problemos.md` per `/po-wiki-update`: 👤 produkcijos šablonas, `email_sent` riba lokaliai
  - [x] 6.6 `/po-report`: ataskaita vartotojui su ekrano nuotraukomis ir produkcijos 👤 žingsniais

## Vėlesni darbai (vartotojo sprendimas 2026-12-16, ne šio sąrašo apimtis)

- CAPTCHA slaptažodžio atkūrimo užklausai (SEC-003: masinis siuntimas, valandinės laiškų ribos išnaudojimas).
- Next.js atnaujinimas (`npm audit`: `next` critical/high spragos, buvusios prieš šį darbą).
- Draudimas rodyti programą kitų svetainių rėmeliuose (`X-Frame-Options: DENY`, `frame-ancestors 'none'` `next.config.ts`; 4 užd. SEC-002, visai programai).

## Execution Strategy

PARALLEL GROUP 1 (no dependencies):
+-- Task 1: kelių kategorijos, klaidų tekstai, validacija [MCP: context7] [Guard: security-guard, language-guard]
+-- Task 2: LT laiško šablonas lokaliai [MCP: context7] [Guard: language-guard, email-guard]

SEQUENTIAL GROUP 2 (depends on Task 1):
+-- Task 3: `/forgot-password` + nuoroda `/login` [Agent: security-reviewer] [Skill: test-driven-development]
+-- Task 4: `/auth/confirm` [Agent: security-reviewer] [Guard: risk-assessor]

SEQUENTIAL GROUP 3 (depends on Tasks 1, 4):
+-- Task 5: `/reset-password` + `NoticeToast` [MCP: context7, playwright] [Skill: test-driven-development]

FINAL VERIFICATION:
+-- Task 6: E2E su Mailpit, dokumentacija, ataskaita [Guard: language-guard, test-quality-guardian] [Agent: completion-auditor]

## Risk Assessment

### Risk per Task

| Task | Risk | Impact                       | What Could Break                                                                                                         | Mitigation                                                                     |
| ---- | ---- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| 1    | HIGH | Prisijungimas visiems        | `/reset-password` į `PUBLIC_PATHS` → atkūrimo sesija išmetama į `/deals`; `OPEN_PATHS` prefiksas atveria saugomus kelius | Testai abiem kryptims kiekvienam keliui; `isPublic` prefikso logika peržiūrėta |
| 1.6  | MED  | Registracija / prisijungimas | `authSchema` refaktoringas pakeičia esamų formų klaidas                                                                  | Esami `auth-validation.test.ts` turi likti žali be pakeitimų                   |
| 2    | LOW  | Tik lokalūs laiškai          | Neteisinga `config.jsonc` struktūra → `supabase start` krenta                                                            | Perkrauti iškart, laišką patikrinti Mailpit'e                                  |
| 3    | MED  | Privatumas                   | Skirtingas atsakymas išduoda paskyrą                                                                                     | Testas: identiškas `AuthState` trimis atvejais                                 |
| 4    | HIGH | Sesija                       | Atviras nukreipimas; sesijos slapukai neperduodami su `redirect()`                                                       | Fiksuoti tikslai; E2E patvirtina sesiją po nuorodos                            |
| 5    | HIGH | Slaptažodis                  | `redirect` `try` viduje praryjamas; veiksmas be sesijos; XSS per `notice`                                                | Testai; fiksuotas žemėlapis                                                    |
| 6    | MED  | Pasitikėjimas rezultatu      | E2E CI'e praleidžiamas → laiško kelias tikrinamas tik lokaliai                                                           | Aiški `skip` priežastis; vienetiniai testai dengia logiką                      |

### Assumptions Verified

- [x] `/reset-password` negali būti `PUBLIC_PATHS` - prisijungęs būtų nukreiptas į `/deals` (VERIFIED: `lib/auth/routes.ts` 13-14 eil.)
- [x] `requireUser()` meta išimtį, ne grąžina klaidą (VERIFIED: šviežių akių skaitytojas, `lib/auth/require-user.ts`)
- [x] Toaster jau įjungtas `app/layout.tsx` 33 eil. (VERIFIED)
- [x] CI Supabase be Mailpit (`.github/workflows/ci.yml` 105, 145 eil.) (VERIFIED)
- [x] Naujų priklausomybių nereikia (VERIFIED: `sonner`, `zod`, `@supabase/ssr` jau yra)
- [x] `resetPasswordForEmail` neegzistuojančiam adresui grąžina be klaidos (VERIFIED: 3 užd. naršyklėje - tas pats pranešimas, laiškas tik egzistuojančiam)
- [x] `verifyOtp` įrašo slapukus į `redirect()` atsakymą (VERIFIED: 4 užd. curl `Set-Cookie`, dabar Server Action; 6.1 E2E)
- [x] CLI 3.x `config.jsonc` priima `template.recovery.content_path` (VERIFIED: 2.4, laiškas LT Mailpit'e)
- [x] `updateUser` grąžina `same_password` kodą (VERIFIED: 5 užd. su tikru Supabase, ekrano nuotrauka 5)
- [x] `useSearchParams` `app/(app)/layout.tsx` - apgaubta `Suspense` pagal Next.js 16 dokumentaciją; build žalias (VERIFIED: 5.6)

### Safe Execution Order

1. Task 2 (LOW, nepriklausomas) ir Task 1 (HIGH, bet gryna logika su testais).
2. Task 3 (MED).
3. Task 4 (HIGH).
4. Task 5 (HIGH).
5. Task 6 (galutinė patikra).
