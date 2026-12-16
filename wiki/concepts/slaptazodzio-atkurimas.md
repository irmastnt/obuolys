---
type: concept
created: 2026-12-16
updated: 2026-12-16
sources:
  - docs/requirements/REQ-2026-12-16-001-pamirsau-slaptazodi.md
  - docs/requirements/brainstorms/BRAINSTORM-2026-12-16-pamirsau-slaptazodi.md
  - docs/tasks/tasks-REQ-2026-12-16-001-pamirsau-slaptazodi.md
---

# Slaptažodžio atkūrimas („Pamiršau slaptažodį“)

**Būsena (2026-12-16): suplanuota, neįgyvendinta.** PRD: `docs/requirements/REQ-2026-12-16-001-pamirsau-slaptazodi.md`;
užduotys: `docs/tasks/tasks-REQ-2026-12-16-001-pamirsau-slaptazodi.md`.

**Slaptažodžio atkūrimas** - neprisijungęs vartotojas per laišką el. paštu nusistato naują slaptažodį.
_Vengti_: „slaptažodžio resetas“, „password reset“.

## Planuojamas kelias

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

## Susiję

- [[wiki/concepts/mini-crm]] - prisijungimo pagrindas (`proxy.ts`, `lib/auth/routes.ts`, `requireUser()`).
- [[wiki/concepts/zinomos-problemos]] - „Lokaliai po registracijos įleidžia, produkcijoje - ne“ (Site URL, įmontuotas paštas).
