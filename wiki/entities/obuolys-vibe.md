---
type: entity
created: 2026-12-11
updated: 2026-12-11
sources:
  - package.json
  - .po-config.json
  - git 122f481..acee923
---

# obuolys-vibe

Next.js startinis projektas (`@ponasobuolys/advanced-vibe-coding-starter`), ant kurio mokymosi tikslu
kuriamas asmeninis mini CRM (`docs/requirements/REQ-2026-12-06-001-mini-crm.md`).

## Stack

- **Framework:** Next.js `~16.2` (Turbopack), React `~19.2`, TypeScript.
- **UI:** Tailwind CSS 4, shadcn komponentai `components/ui/` (`button`, `card`, `dialog`, `input`,
  `select` ir kt.), `sonner` pranešimams, `lucide-react` ikonoms.
- **Validacija:** `zod` 4.
- **DB:** Supabase (planuojama vietinė per Docker; `supabase/` aplanko dar nėra).
- **Testai:** Vitest (`npx vitest run`), Playwright (`npm run test:e2e`, testų dar nėra).
- **Mokėjimai:** nėra.

## Struktūra

- `app/` - `layout.tsx`, `page.tsx`, `globals.css` (kol kas startinis puslapis).
- `components/ui/` - shadcn bazinis UI rinkinys.
- `lib/utils.ts` - `cn()` klasių suliejimas.

## Ribos (`.po-config.json` → `config`)

Failas ≤ 300 eilučių, funkcija ≤ 50, komponentas ≤ 250; testų padengimas ≥ 80 %. UI kalba - lietuvių.

## Susiję

- [[wiki/concepts/pow-workflow]] - darbo eiga ir commit patikra šiame projekte.
