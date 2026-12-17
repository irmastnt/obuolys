---
type: index
created: 2026-04-25
updated: 2026-12-16
---

# Wiki · Puslapių katalogas

Šis failas yra jūsų wiki turinio lentelė. Memoriki / Claude Code pats ją atnaujina, kai ingestuoja naujus šaltinius iš `raw/`.

**Neredaguokite rankiniu būdu** — viskas atnaujinama per `mempalace mine .` arba Claude Code užklausą "atnaujink wiki".

## Entities (žmonės, kompanijos)

- [[wiki/entities/obuolys-vibe]] - projektas: Next.js 16 + Supabase startas, mini CRM

## Concepts (idėjos, framework'ai, terminai)

- [[wiki/concepts/pow-workflow]] - POW darbo eiga: AGENTS.md adapteris, commit patikra, drift
- [[wiki/concepts/mini-crm]] - mini CRM: būsena, gryna logika, sprendimai kode
- [[wiki/concepts/zinomos-problemos]] - žinomi spąstai: commit patikra, E2E, DB, CI, Node/Dependabot
- [[wiki/concepts/slaptazodzio-atkurimas]] - „Pamiršau slaptažodį“: įgyvendinta (REQ-2026-12-16-001)

## Sources (išoriniai šaltiniai)

_(Kol nėra įkelta jokių šaltinių)_

## Synthesis (kryžminė analizė)

_(Kol nėra įkelta jokių šaltinių)_

---

## Kaip tai veikia

1. Įmesite failą į `raw/` (pvz., `raw/stripe-api-notes.md`).
2. Claude Code perskaito failą, išskaido į entities + concepts.
3. Sukuria puslapius `wiki/entities/<name>.md` ir `wiki/concepts/<name>.md`.
4. Atnaujina šį indeksą.
5. Įrašo operaciją į `wiki/log.md`.

**Užklausos metu** — Claude Code ieško per šį indeksą, atranda relevant puslapius, ir sintezuoja atsakymą su cross-links.
