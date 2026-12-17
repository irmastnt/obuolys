---
type: concept
created: 2026-12-16
updated: 2026-12-16
sources:
  - docs/requirements/REQ-2026-12-16-001-pamirsau-slaptazodi.md
  - docs/requirements/brainstorms/BRAINSTORM-2026-12-16-pamirsau-slaptazodi.md
  - docs/tasks/done/tasks-REQ-2026-12-16-001-pamirsau-slaptazodi.md
  - app/(auth)/actions.ts
  - app/(auth)/auth/confirm/page.tsx
  - app/(auth)/reset-password/page.tsx
  - components/app/notice-toast.tsx
  - tests/e2e/password-reset.spec.ts
---

# Slaptažodžio atkūrimas („Pamiršau slaptažodį“)

**Būsena (2026-12-16): įgyvendinta, visos 6 užduotys su DoD (žr. „Įgyvendinimas“ apačioje).** PRD: `docs/requirements/REQ-2026-12-16-001-pamirsau-slaptazodi.md`;
užduotys: `docs/tasks/done/tasks-REQ-2026-12-16-001-pamirsau-slaptazodi.md`.

**Slaptažodžio atkūrimas** - neprisijungęs vartotojas per laišką el. paštu nusistato naują slaptažodį.
_Vengti_: „slaptažodžio resetas“, „password reset“.

## Planuojamas kelias (pradinis planas; 4 žingsnis pakeistas - žr. „Įgyvendinimas“)

1. `/login` → nuoroda „Pamiršote slaptažodį?“ → `/forgot-password` (viešas).
2. `requestPasswordReset` → `resetPasswordForEmail`; atsakymas visada vienodas, net dažnio ribos atveju
   (neatskleidžia, ar paskyra yra).
3. LT laiškas (`supabase/templates/recovery.html`) su nuoroda `/auth/confirm?token_hash=…&type=recovery`.
4. `/auth/confirm` (Route Handler, „visada atviras“ kelias) → `verifyOtp` → `/reset-password`;
   klaida → `/forgot-password?expired=1`.
5. `/reset-password` (saugomas, ne viešas!) → `updatePassword` (`requireUser()`) → `/deals?notice=password-changed`.

## Užduočių struktūra

1. Kelių kategorijos, klaidų tekstai, validacija (high) · 2. LT laiškas lokaliai (low) - lygiagrečiai.
3. `/forgot-password` (medium) ir 4. `/auth/confirm` (high) - po 1.
5. `/reset-password` + `NoticeToast` (high) - po 1 ir 4. · 6. E2E su Mailpit, dokumentacija, ataskaita.

## Svarbūs sprendimai

- `token_hash`, ne PKCE `?code=`: nuoroda veikia ir kitoje naršyklėje ar įrenginyje, bet reikia keisti laiško šabloną.
- Produkcijoje šabloną 👤 vartotojas įklijuoja Supabase valdymo puslapyje - be to laiškas angliškas ir nuoroda
  neapdorojama.
- Jokio `next` parametro - nukreipimai tik į fiksuotus kelius.
- `updatePassword`: `requireUser()` meta išimtį - ją gaudyti, o `redirect()` kviesti UŽ `try`, nes jis pats meta išimtį.

## Įgyvendinimas (2026-12-16)

Galutinis kelias:

1. `/login` → „Pamiršote slaptažodį?“ → `/forgot-password` → `requestPasswordReset` (`app/(auth)/actions.ts`).
2. Laiškas `supabase/templates/recovery.html` → `/auth/confirm?token_hash=…&type=recovery`.
3. `/auth/confirm` - **puslapis** su mygtuku „Tęsti“ (ne Route Handler): atidarius nuorodą tik patikrinama jos
   forma (`isTokenHash`); žetonas panaudojamas `confirmRecovery` (Server Action, POST) paspaudus. Taip pašto
   skeneriai nesunaudoja vienkartinės nuorodos, o svetima nuoroda tyliai neprijungia prie svetimos paskyros.
4. `/reset-password` rodo „Keičiate paskyros {el. paštas} slaptažodį.“ → `updatePassword`: `requireUser()` pirmas
   (be sesijos → `/forgot-password?expired=1`), `newPasswordSchema`, `updateUser`, tada
   `signOut({ scope: "others" })` - kitos paskyros sesijos atjungiamos.
5. `/deals?notice=password-changed` → `components/app/notice-toast.tsx` (įjungtas `app/(app)/layout.tsx` su
   `Suspense`) rodo „Slaptažodis pakeistas.“ ir išvalo `?notice`. Nepavykus atjungti kitų sesijų -
   `?notice=password-changed-sessions-kept` ir įspėjimas. Tekstai tik iš fiksuoto sąrašo (`Object.hasOwn`).

Patikra: vienetiniai testai (100 % paliestų failų), E2E `tests/e2e/password-reset.spec.ts` (visas kelias per
Mailpit; CI be Mailpit - praleidžiamas, blogos nuorodos testas vyksta visada).

Atvira (vartotojo sprendimas): prisijungęs vartotojas gali keisti slaptažodį be senojo (Supabase numatyta);
CAPTCHA, Next.js atnaujinimas, `frame-ancestors` - „Vėlesni darbai“ užduočių faile.

## Susiję

- [[wiki/concepts/mini-crm]] - prisijungimo pagrindas (`proxy.ts`, `lib/auth/routes.ts`, `requireUser()`).
- [[wiki/concepts/zinomos-problemos]] - „Lokaliai po registracijos įleidžia, produkcijoje - ne“ (Site URL, įmontuotas paštas);
  skiltis „Slaptažodžio atkūrimas“ (produkcijos šablonas, laiškų riba, E2E).
