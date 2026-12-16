---
type: brainstorm
created: 2026-12-16
updated: 2026-12-16
feature: pamirsau-slaptazodi
prd: docs/requirements/REQ-2026-12-16-001-pamirsau-slaptazodi.md
status: done
---

# Grill-Me Discovery: Pamiršau slaptažodį

## Approach (santrauka)

Prisijungimo puslapyje atsiranda nuoroda „Pamiršote slaptažodį?“. Vartotojas įveda el. pašto adresą, Supabase
išsiunčia atkūrimo laišką, vartotojas per laišką patenka į puslapį, kur nustato naują slaptažodį.

Faktai iš kodo (2026-12-16):

- Viešos tik `/login`, `/signup` (`lib/auth/routes.ts`); prisijungęs iš jų nukreipiamas į `/deals`.
- Nėra `/auth/confirm` ar `/auth/callback` maršruto - laiško nuorodos šiandien niekur „neapdorojamos“ programoje.
- Formos: `app/(auth)/actions.ts` + `auth-form.tsx` (`useActionState`, `AuthState { error, message }`).
- Lokaliai laiškai matomi Mailpit (`local_smtp`, prievadas 54324); CI Mailpit išjungtas (`-x mailpit`).
- Produkcijoje - įmontuotas Supabase paštas (keli laiškai per valandą), Site URL = Vercel adresas.

## Key Decisions

- Atkūrimas per nuorodą laiške (ne kodą) - įprasčiausia vartotojams.
- Išsaugojus naują slaptažodį - iškart į `/deals` (sesija jau sukurta per nuorodą), pranešimas „Slaptažodis pakeistas.“
- Užklausos atsakymas visada vienodas („Jei šiuo adresu yra paskyra, išsiuntėme laišką…“) - neatskleidžiam, ar paskyra yra.
- Laiško nuoroda veda į naują maršrutą `/auth/confirm?token_hash=…&type=recovery` (`verifyOtp`), ne PKCE `?code=` -
  veikia ir atidarius laišką kitoje naršyklėje/įrenginyje. Reikia keisti laiško šabloną; laiškas lietuviškas.

## Open Flags

- [ ] 👤 Produkcijos Supabase: įklijuoti LT „Reset Password“ šabloną; patikrinti Redirect URLs.
- [ ] Įmontuotas Supabase paštas - tik keli laiškai per valandą; ar reikės savo SMTP (Resend ir pan.) - vėliau.

## Q&A Log

### Q1: Nuoroda ar kodas laiške?

- Recommended: nuoroda laiške
- Answer: A (nuoroda)

### Q2: Kas po naujo slaptažodžio išsaugojimo?

- Recommended: iškart į `/deals` su pranešimu „Slaptažodis pakeistas.“
- Answer: A (iškart į `/deals`)

### Q3: Ką rodyti, kai el. pašto sistemoje nėra?

- Recommended: visada tą patį neutralų pranešimą (neatskleisti, ar paskyra yra)
- Answer: A (visada tas pats pranešimas)

### Q4: Laiško kalba?

- Recommended: lietuviškas šablonas (lokaliai `supabase/templates/recovery.html` per `config.jsonc`; produkcijoje vartotojas įklijuoja Supabase valdymo puslapyje)
- Answer: A (lietuviškai)

## Glossary Deltas

**Slaptažodžio atkūrimas**: neprisijungęs vartotojas per laišką el. paštu nusistato naują slaptažodį.
_Vengti_: „slaptažodžio resetas“, „password reset“.

## ADR Candidates
