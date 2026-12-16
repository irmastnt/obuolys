---
type: entity
created: 2026-12-11
updated: 2026-12-16
sources:
  - package.json
  - .github/workflows/ci.yml
  - .po-config.json
  - git 122f481..acee923
---

# obuolys-vibe

Next.js startinis projektas (`@ponasobuolys/advanced-vibe-coding-starter`), ant kurio mokymosi tikslu
kuriamas asmeninis mini CRM (`docs/requirements/REQ-2026-12-06-001-mini-crm.md`).

## Stack

- **Node.js:** 26.x (`package.json` `engines`, CI ir Vercel; iki 2026-12-16 - 20).
- **Framework:** Next.js `~16.2` (Turbopack), React `~19.2`, TypeScript.
- **UI:** Tailwind CSS 4, shadcn komponentai `components/ui/` (`button`, `card`, `dialog`, `input`,
  `select` ir kt.), `sonner` pranešimams, `lucide-react` ikonoms.
- **Validacija:** `zod` 4.
- **DB:** Supabase vietinė per Docker (CLI 3.6, `supabase/config.jsonc`); `@supabase/supabase-js`, `@supabase/ssr`.
  RLS testai - `npm run test:rls` (`supabase/tests/`), tipai - `lib/supabase/database.types.ts`.
- **Testai:** Vitest (`npx vitest run`, padengimas `--coverage` per `@vitest/coverage-v8`), Playwright
  (`npm run test:e2e`, tik `chromium`, testų dar nėra).
- **Mokėjimai:** nėra.

## Struktūra

- `app/` - `layout.tsx`, `page.tsx`, `globals.css` (kol kas startinis puslapis).
- `components/ui/` - shadcn bazinis UI rinkinys.
- `lib/utils.ts` - `cn()` klasių suliejimas.
- `lib/validation/`, `lib/auth/`, `lib/*.ts` - mini CRM gryna logika, žr. [[wiki/concepts/mini-crm]].

## Ribos (`.po-config.json` → `config`)

Failas ≤ 300 eilučių, funkcija ≤ 50, komponentas ≤ 250; testų padengimas ≥ 80 %. UI kalba - lietuvių.

## Susiję

- [[wiki/concepts/pow-workflow]] - darbo eiga ir commit patikra šiame projekte.
- [[wiki/concepts/mini-crm]] - kuriama funkcija ir jos būsena.
