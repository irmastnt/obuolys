#!/usr/bin/env bash
# hooks/format-changed.sh
# ============================================================================
# PostToolUse hook (matcher: Edit|Write) - automatinis formatavimas po failo
# redagavimo. Stack-aware pagal failo plėtinį.
# ----------------------------------------------------------------------------
# VISADA exit 0 (formatavimas neprivalo blokuoti). Jei formatter'io nėra PATH'e -
# tyliai praleidžia. NEregistruotas plugin lygyje; įjungiamas tik per /po-init.
# ============================================================================

set -uo pipefail

INPUT=$(cat 2>/dev/null || true)

if [ -z "${PO_FORMAT_SINGLE_FILE+x}" ]; then
  _po_hook_input=""
  for d in "${PLUGIN_ROOT:-}/hooks" "${CLAUDE_PLUGIN_ROOT:-}/hooks" ".codex/hooks" ".claude/hooks" "$(dirname "${BASH_SOURCE[0]:-$0}")"; do
    if [ -n "$d" ] && [ "$d" != "/hooks" ] && [ -f "$d/hook-input.sh" ]; then
      _po_hook_input="$d/hook-input.sh"
      break
    fi
  done
  if [ -n "$_po_hook_input" ]; then
    # shellcheck disable=SC1090
    . "$_po_hook_input"
    FILES=$(po_hook_changed_paths "$INPUT" 2>/dev/null)
  else
    command -v jq >/dev/null 2>&1 || exit 0
    FILES=$(printf '%s' "$INPUT" | jq -r '.tool_input.file_path // empty' 2>/dev/null)
  fi
  [ -n "$FILES" ] || exit 0
  while IFS= read -r _po_changed_file; do
    [ -n "$_po_changed_file" ] || continue
    PO_FORMAT_SINGLE_FILE="$_po_changed_file" bash "${BASH_SOURCE[0]:-$0}" </dev/null
  done <<EOF
$FILES
EOF
  exit 0
fi

FILE="$PO_FORMAT_SINGLE_FILE"
[ -n "$FILE" ] && [ -f "$FILE" ] || exit 0

# Tik repo VIDUJE esantys failai. Edit/Write gali nurodyti absoliutų kelią už projekto ribų;
# auto-format neturi keisti nesusijusių vartotojo failų (data-loss rizika). PILNAI išskleidžiam
# FILE (įsk. paties failo symlink'ą), kad symlink repo viduje, rodantis į išorę, neapgautų.
if command -v realpath >/dev/null 2>&1; then
  _po_file_real=$(realpath "$FILE" 2>/dev/null) || exit 0
else
  # Be realpath: symlink failo saugiai išskleisti negalim -> atmetam.
  [ -L "$FILE" ] && exit 0
  _po_file_real=$(cd "$(dirname "$FILE")" 2>/dev/null && pwd -P)/$(basename "$FILE") || exit 0
fi
# Windows (Git Bash): tas pats failas turi kelias rašybas. Claude perduoda `C:\Users\...`, realpath
# grąžina `C:/Users/...`, o repo šaknis žemiau virsta `/c/Users/...`: palyginimas niekada
# nesutapdavo ir automatinis formatavimas Windows aplinkoje tyliai neveikė. Aplanką pervedam per
# tą patį `cd && pwd -P`, kaip ir repo šaknį, kad abi pusės būtų vienos rašybos. Kitur tai nieko nekeičia.
_po_file_dir=$(cd "$(dirname "$_po_file_real")" 2>/dev/null && pwd -P) || exit 0
_po_file_real="${_po_file_dir%/}/$(basename "$_po_file_real")"
_po_repo_root=$(git rev-parse --show-toplevel 2>/dev/null) || exit 0
_po_repo_root=$(cd "$_po_repo_root" 2>/dev/null && pwd -P) || exit 0
case "$_po_file_real" in
  "$_po_repo_root"/*) : ;;
  *) exit 0 ;;
esac

# Praleisti generuotus / vendor / repo-internals failus. SVARBU: tikrinam IŠSKLEISTĄ kelią
# ($_po_file_real), NE originalų $FILE - kitaip symlink repo viduje (pvz. link.ts -> .git/config)
# apeitų skip ir formatter sugadintų .git / node_modules / generated failus.
case "$_po_file_real" in
  */.git/*|*/node_modules/*|*/dist/*|*/build/*|*/vendor/*|*/.next/*|*.generated.*|*.min.*) exit 0 ;;
esac

# Konfigūracija (PO_FORMAT_CMD). TRUST: pirmenybė patikimam plugin'ui, tada repo .claude/hooks (OA).
_po_find_hook_dir() {
  for d in "${PLUGIN_ROOT:-}/hooks" "${CLAUDE_PLUGIN_ROOT:-}/hooks" ".codex/hooks" ".claude/hooks" "$(dirname "${BASH_SOURCE[0]:-$0}")"; do
    if [ -n "$d" ] && [ "$d" != "/hooks" ] && [ -f "$d/po-config.sh" ]; then
      printf '%s' "$d"; return 0
    fi
  done
  printf '%s' "."
}
PO_HOOK_DIR=$(_po_find_hook_dir)
if [ -f "$PO_HOOK_DIR/po-config.sh" ]; then
  # shellcheck disable=SC1090
  . "$PO_HOOK_DIR/po-config.sh"
fi

# Žinomam formatter'iui grąžina HARDCODED saugų argv (binaris + write flag'ai). Grąžina ne-0,
# jei formatter'is nepalaikomas. SVARBU: config'o pateikti args NENAUDOJAMI - tik šis fiksuotas
# argv. Taip užkertamas kelias `prettier --plugin ./evil` tipo arg injection'ui iš .po-config.json.
_po_formatter_argv() {
  case "$1" in
    prettier)     printf 'prettier --write' ;;
    biome)        printf 'biome format --write' ;;
    dprint)       printf 'dprint fmt' ;;
    ruff)         printf 'ruff format' ;;
    black)        printf 'black' ;;
    gofmt)        printf 'gofmt -w' ;;
    rustfmt)      printf 'rustfmt' ;;
    clang-format) printf 'clang-format -i' ;;
    swiftformat)  printf 'swiftformat' ;;
    ktlint)       printf 'ktlint -F' ;;
    terraform)    printf 'terraform fmt' ;;
    google-java-format) printf 'google-java-format --replace' ;;
    pint)         printf 'pint' ;;
    php-cs-fixer) printf 'php-cs-fixer fix' ;;
    *)            return 1 ;;
  esac
}

# Saugus PO_FORMAT_CMD vykdymas. Grąžina 0 jei suformatavo, ne-0 jei ATMESTA (caller'is grįžta
# prie hardcoded fallback'o). Trust boundary: format_cmd ateina iš projekto .po-config.json, o
# hook'as paleidžiamas AUTOMATIŠKAI. Todėl:
#   - atmetam shell metaženklus / naujas eilutes / glob'us (set -f);
#   - binaris turi būti PATH vardas (be '/');
#   - config'as TIK PARENKA formatter'į; vykdymo argv yra HARDCODED (config args ignoruojami),
#     kad `--plugin`/`--config`/`--require ./evil` ir pan. neįkrautų kodo;
#   - package-runner'iai (npx/uv/...) nepalaikomi - runner-formatavimą tvarko hardcoded fallback.
_po_run_format_cmd() {
  _fmt_file="$1"
  case "$PO_FORMAT_CMD" in
    *';'*|*'&'*|*'|'*|*'$'*|*'`'*|*'>'*|*'<'*|*'('*|*')'*|*'{'*|*'}'*|*'\'*) return 1 ;;
  esac
  [ "$PO_FORMAT_CMD" = "${PO_FORMAT_CMD%%[$'\n\r']*}" ] || return 1
  set -f
  # shellcheck disable=SC2086
  set -- $PO_FORMAT_CMD
  set +f
  [ "$#" -ge 1 ] || return 1
  case "$1" in */*) return 1 ;; esac
  _argv=$(_po_formatter_argv "$1") || return 1
  # Radinys UB: jei sukonfigūruoto formatter'io binaris NEprieinamas tiesiogiai PATH'e, grąžinam
  # ne-0, kad caller'is paleistų plėtinio fallback'ą (pvz. `npx --no-install prettier`). Be šito
  # `|| true; return 0` praryja nesėkmę ir auto-format tyliai nustotų veikti, kai prettier yra tik
  # per npx. Pats hook'as vis tiek exit'ina 0 (formatavimas neblokuoja).
  command -v "$1" >/dev/null 2>&1 || return 1
  set -f
  # shellcheck disable=SC2086
  set -- $_argv "$_fmt_file"
  set +f
  "$@" >/dev/null 2>&1 || true
  return 0
}

# Formatter'iams perduodam CANONICAL absoliutų kelią ($_po_file_real), NE originalų $FILE: failo
# vardas gali būti option-panašus (pvz. `--plugin=evil.js`), o absoliutus kelias prasideda '/'
# ir nebus interpretuojamas kaip opcija (radinys: filename kaip formatter opcija).
# Plėtinį irgi tikrinam pagal IŠSKLEISTĄ kelią (symlink taikinio), ne $FILE.
case "$_po_file_real" in
  *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs|*.json|*.css|*.scss|*.html|*.md|*.yml|*.yaml)
    if [ -n "${PO_FORMAT_CMD:-}" ] && _po_run_format_cmd "$_po_file_real"; then
      :
    elif command -v prettier >/dev/null 2>&1; then
      prettier --write "$_po_file_real" >/dev/null 2>&1 || true
    elif command -v npx >/dev/null 2>&1; then
      npx --no-install prettier --write "$_po_file_real" >/dev/null 2>&1 || true
    fi
    ;;
  *.py)
    if [ -n "${PO_FORMAT_CMD:-}" ] && _po_run_format_cmd "$_po_file_real"; then
      :
    elif command -v ruff >/dev/null 2>&1; then
      ruff format "$_po_file_real" >/dev/null 2>&1 || true
    elif command -v black >/dev/null 2>&1; then
      black "$_po_file_real" >/dev/null 2>&1 || true
    fi
    ;;
  *.go)
    if [ -n "${PO_FORMAT_CMD:-}" ] && _po_run_format_cmd "$_po_file_real"; then
      :
    elif command -v gofmt >/dev/null 2>&1; then
      gofmt -w "$_po_file_real" >/dev/null 2>&1 || true
    fi
    ;;
  *.rs)
    if [ -n "${PO_FORMAT_CMD:-}" ] && _po_run_format_cmd "$_po_file_real"; then
      :
    elif command -v rustfmt >/dev/null 2>&1; then
      rustfmt "$_po_file_real" >/dev/null 2>&1 || true
    fi
    ;;
  *.c|*.cc|*.cpp|*.h|*.hpp)
    if [ -n "${PO_FORMAT_CMD:-}" ] && _po_run_format_cmd "$_po_file_real"; then
      :
    elif command -v clang-format >/dev/null 2>&1; then
      clang-format -i "$_po_file_real" >/dev/null 2>&1 || true
    fi
    ;;
  *.swift)
    if [ -n "${PO_FORMAT_CMD:-}" ] && _po_run_format_cmd "$_po_file_real"; then
      :
    elif command -v swiftformat >/dev/null 2>&1; then
      swiftformat "$_po_file_real" >/dev/null 2>&1 || true
    fi
    ;;
  *.kt|*.kts)
    if [ -n "${PO_FORMAT_CMD:-}" ] && _po_run_format_cmd "$_po_file_real"; then
      :
    elif command -v ktlint >/dev/null 2>&1; then
      ktlint -F "$_po_file_real" >/dev/null 2>&1 || true
    fi
    ;;
  *.java)
    if [ -n "${PO_FORMAT_CMD:-}" ] && _po_run_format_cmd "$_po_file_real"; then
      :
    elif command -v google-java-format >/dev/null 2>&1; then
      google-java-format --replace "$_po_file_real" >/dev/null 2>&1 || true
    fi
    ;;
  *.tf)
    if [ -n "${PO_FORMAT_CMD:-}" ] && _po_run_format_cmd "$_po_file_real"; then
      :
    elif command -v terraform >/dev/null 2>&1; then
      terraform fmt "$_po_file_real" >/dev/null 2>&1 || true
    fi
    ;;
  *.php)
    if [ -n "${PO_FORMAT_CMD:-}" ] && _po_run_format_cmd "$_po_file_real"; then
      :
    elif command -v pint >/dev/null 2>&1; then
      pint "$_po_file_real" >/dev/null 2>&1 || true
    elif command -v php-cs-fixer >/dev/null 2>&1; then
      php-cs-fixer fix "$_po_file_real" >/dev/null 2>&1 || true
    fi
    ;;
esac

exit 0
