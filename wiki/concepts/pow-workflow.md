---
type: concept
created: 2026-12-11
updated: 2026-12-11
sources:
  - .po-config.json
  - .claude/hooks/pre-commit.sh
  - .claude/settings.json
  - AGENTS.md
  - CLAUDE.md
  - git 122f481..acee923
---

# POW (ponas-obuolys workflow) šiame projekte

Įskiepis `ponas-obuolys` v4.2.0, šaltinis - vartotojo šakutė `irmastnt/cwk`
(`.claude/settings.json` → `extraKnownMarketplaces`, `autoUpdate: true`).
Projektas: [[wiki/entities/obuolys-vibe]].

## Instrukcijų failai

- `AGENTS.md` - kanoninės projekto instrukcijos (Next.js įspėjimas + konstitucija + CWK skyrius).
- `CLAUDE.md` - plonas adapteris: eilutė `@AGENTS.md` ir „Claude pastabos“. Bendras taisykles rašyk
  į `AGENTS.md`.

## Commit patikra

- `.git/hooks/pre-commit` - trumpas paleidiklis; jis paleidžia `.claude/hooks/pre-commit.sh` tik jei
  failo kontrolinė suma sutampa su `.git/po-trusted.sha256` (po rankinio pakeitimo - `po-sync.sh pin`).
- Režimas `combined`: vienas `claude --model sonnet` kvietimas visiems suveikusiems tikrintojams.
- Tikrintojai (`enabled_guards`): `risk-assessor`, `file-size-guard`, `security-guard`,
  `test-coverage-guard`, `db-migration-guard`, `dependency-guardian`. Jų aprašai -
  `.claude/po-guards/*.md`. `language-guard` sąmoningai išjungtas (naudojamas rankiniu
  `/po-lang-review`).
- **docs-gate:** jei keičiamas `CLAUDE.md`, tikrinama, ar adapteris tebeįsikelia `AGENTS.md`;
  migracijos commit'e visas senas `CLAUDE.md` turinys turi būti `AGENTS.md`.
- **Wiki / docs atsilikimas:** blokuoja nuo 3 commit'ų (`block_commit_on_drift: true`).
  Atskaitos taškas `0f78f3e`. Docs stebimi aplankai: `app/`, `lib/`, `components/`,
  `supabase/migrations/`.
- Apsauga nuo nusileidimo: jei `.po-config.json` yra tarp commit'inamų failų, patikra naudoja
  ankstesnės (HEAD) versijos reikšmes - konfigūracijos pakeitimus commit'ink atskirai.

## Kiti automatai

- `.claude/hooks/format-changed.sh` - Prettier po kiekvieno Edit/Write.
- `danger_guard` - klausia prieš darbą naikinančias komandas.
- `verify_gate.on_stop: remind` - primena apie nepaleistas patikras sesijos pabaigoje.
- Būsenos juosta įjungta globaliai (`~/.claude/statusline.sh`).
