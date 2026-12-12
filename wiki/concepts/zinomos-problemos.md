---
type: concept
created: 2026-12-12
updated: 2026-12-12
sources:
  - .claude/hooks/pre-commit.sh
  - .claude/settings.json
  - .po-config.json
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
