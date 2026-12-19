#!/usr/bin/env bash
# Testa install-keybindings.sh e update.sh --migrate num HOME temporário,
# com um `claude` falso no PATH (o estado dele fica em arquivos), e roda os
# testes do manual.py da skill manual-tecnico. O scripts/release.sh roda este
# antes de subir a versão.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
fails=0
ok() { echo "  ✔ $1"; }
no() { echo "  ✘ $1"; fails=$((fails + 1)); }
check() { if eval "$2"; then ok "$1"; else no "$1"; fi; }

mkdir -p "$work/bin"
cat > "$work/bin/claude" <<'FAKE'
#!/usr/bin/env bash
# claude falso: plugins e marketplaces em $FAKE_STATE; FAKE_FAIL=<passo> falha nele.
set -euo pipefail
s=$FAKE_STATE
touch "$s/plugins" "$s/markets"
echo "$*" >> "$s/calls"
list() { jq -R -s --arg k "$2" 'split("\n") | map(select(. != "") | {($k): .})' "$s/$1"; }
fail() { [ "${FAKE_FAIL:-}" = "$1" ] && { echo "falha simulada: $1" >&2; exit 1; } || true; }
case "$*" in
  "plugin list --json") list plugins id ;;
  "plugin marketplace list --json") list markets name ;;
  "plugin marketplace add "*) fail market-add; echo ec-studio >> "$s/markets" ;;
  "plugin marketplace remove "*) fail market-remove; grep -vx "$4" "$s/markets" > "$s/m" || true; mv "$s/m" "$s/markets" ;;
  "plugin install "*) fail install; echo "$3" >> "$s/plugins" ;;
  "plugin uninstall "*) fail uninstall; grep -vx "$3" "$s/plugins" > "$s/p" || true; mv "$s/p" "$s/plugins" ;;
  *) ;;
esac
FAKE
chmod +x "$work/bin/claude"

fresh() {
  rm -rf "$work/home" "$work/state"
  mkdir -p "$work/home/.claude" "$work/state"
  printf 'ec-ide@ec-ide\nec-spec@ec-spec\n' > "$work/state/plugins"
  printf 'ec-ide\nec-spec\n' > "$work/state/markets"
  cat > "$work/home/.claude/keybindings.json" <<'JSON'
{"bindings":[{"context":"Global","bindings":{"ctrl+x 0":"diff:previousSource","ctrl+x 5":"settings:periodDay","ctrl+x 7":"settings:sortByTokens","ctrl+x 8":"modelPicker:decreaseEffort","ctrl+x 9":"chat:stash"}}]}
JSON
}
run() { env -u CLAUDE_CONFIG_DIR HOME="$work/home" PATH="$work/bin:$PATH" FAKE_STATE="$work/state" "$@"; }
kb=$work/home/.claude/keybindings.json
baks() { find "$work/home/.claude" -name 'keybindings.json.*.bak' | wc -l; }

echo "migração completa"
fresh
run "$root/scripts/update.sh" --migrate > "$work/out" 2>&1
check "ec-studio instalado, antigos fora" '[ "$(cat "$work/state/plugins")" = "ec-studio@ec-studio" ]'
check "só o marketplace ec-studio" '[ "$(cat "$work/state/markets")" = "ec-studio" ]'
check "instalou antes de desinstalar" '[ "$(grep -n "plugin install" "$work/state/calls" | cut -d: -f1)" -lt "$(grep -n "plugin uninstall" "$work/state/calls" | head -1 | cut -d: -f1)" ]'
check "atalhos 0 a 6 do ec-studio" '[ "$(jq -c "[.bindings[0].bindings | keys[] | select(test(\"ctrl\\\\+x [0-6]\"))] | length" "$kb")" = 7 ]'
check "ctrl+x 7 e 8 podados" '[ "$(jq -r ".bindings[0].bindings[\"ctrl+x 7\"] // \"-\"" "$kb")$(jq -r ".bindings[0].bindings[\"ctrl+x 8\"] // \"-\"" "$kb")" = "--" ]'
check "ctrl+x 9 personalizado mantido, com aviso" '[ "$(jq -r ".bindings[0].bindings[\"ctrl+x 9\"]" "$kb")" = chat:stash ] && grep -q "ctrl+x 9 faz chat:stash" "$work/out"'
check "dois .bak distintos" '[ "$(baks)" = 2 ]'

echo "segunda execução"
before=$(sha1sum "$kb")
: > "$work/state/calls"
run "$root/scripts/update.sh" --migrate > "$work/out" 2>&1
check "nada instalado nem desinstalado" '! grep -qE "install|uninstall|add|remove" "$work/state/calls"'
check "keybindings.json igual, sem .bak novo" '[ "$before" = "$(sha1sum "$kb")" ] && [ "$(baks)" = 2 ]'

echo "falha na instalação"
fresh
before=$(sha1sum "$kb")
if run env FAKE_FAIL=install "$root/scripts/update.sh" --migrate > "$work/out" 2>&1; then no "saiu com erro"; else ok "saiu com erro"; fi
check "antigos continuam instalados" 'grep -qx ec-ide@ec-ide "$work/state/plugins" && grep -qx ec-spec@ec-spec "$work/state/plugins"'
check "keybindings.json intacto, sem .bak" '[ "$before" = "$(sha1sum "$kb")" ] && [ "$(baks)" = 0 ]'

echo "manual.py (skill manual-tecnico)"
manual_tests=$root/mods/ec-studio/skills/manual-tecnico/tests
if ! command -v python3 > /dev/null; then
  no "python3 ausente: os testes do manual não rodaram"
elif python3 -m unittest discover -s "$manual_tests" -t "$manual_tests" > "$work/out" 2>&1; then
  ok "$(grep -E '^Ran [0-9]+ tests' "$work/out")"
else
  cat "$work/out"
  no "testes do manual.py"
fi

[ "$fails" -eq 0 ] && echo "✔ scripts ok" || { echo "✘ $fails falha(s)"; exit 1; }
