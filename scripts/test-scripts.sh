#!/usr/bin/env bash
# Testa install-keybindings.sh e update.sh --migrate num HOME temporário,
# com um `claude` falso no PATH (o estado dele fica em arquivos), e roda os
# testes do manual.py da skill manual-tecnico e do qualidade.py da skill
# qualidade. O scripts/release.sh roda este antes de subir a versão.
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
check "atalhos 0 a 7 do ec-studio" '[ "$(jq -c "[.bindings[0].bindings | keys[] | select(test(\"ctrl\\\\+x [0-7]\"))] | length" "$kb")" = 8 ]'
check "ctrl+x 7 do ec-spec trocado pelo Workbench, 8 podado" '[ "$(jq -r ".bindings[0].bindings[\"ctrl+x 7\"] // \"-\"" "$kb")$(jq -r ".bindings[0].bindings[\"ctrl+x 8\"] // \"-\"" "$kb")" = "settings:periodWeek-" ]'
check "ctrl+x 9 personalizado mantido, com aviso" '[ "$(jq -r ".bindings[0].bindings[\"ctrl+x 9\"]" "$kb")" = chat:stash ] && grep -q "ctrl+x 9 faz chat:stash" "$work/out"'
check "um .bak" '[ "$(baks)" = 1 ]'

echo "segunda execução"
before=$(sha1sum "$kb")
: > "$work/state/calls"
run "$root/scripts/update.sh" --migrate > "$work/out" 2>&1
check "nada instalado nem desinstalado" '! grep -qE "install|uninstall|add|remove" "$work/state/calls"'
check "keybindings.json igual, sem .bak novo" '[ "$before" = "$(sha1sum "$kb")" ] && [ "$(baks)" = 1 ]'

echo "falha na instalação"
fresh
before=$(sha1sum "$kb")
if run env FAKE_FAIL=install "$root/scripts/update.sh" --migrate > "$work/out" 2>&1; then no "saiu com erro"; else ok "saiu com erro"; fi
check "antigos continuam instalados" 'grep -qx ec-ide@ec-ide "$work/state/plugins" && grep -qx ec-spec@ec-spec "$work/state/plugins"'
check "keybindings.json intacto, sem .bak" '[ "$before" = "$(sha1sum "$kb")" ] && [ "$(baks)" = 0 ]'

# ── install-keybindings.sh: os cenários de "Instalação dos atalhos" ──
# A base tem os atalhos 0 a 5 do ec-studio; cada caso acrescenta o 6 e o 7.
kbfile() {
  rm -rf "$work/home"
  mkdir -p "$work/home/.claude"
  jq -c --argjson add "$1" '.bindings[0].bindings |= (with_entries(select(.key | test("ctrl\\+x [0-5]"))) + $add)' \
    "$root/mods/ec-studio/keybindings.example.json" > "$kb"
}
keys67() { jq -r '.bindings[0].bindings | "\(.["ctrl+x 6"] // "-") \(.["ctrl+x 7"] // "-")"' "$kb"; }
install() { run "$root/scripts/install-keybindings.sh" "$@" > "$work/out" 2>&1; }

echo "tecla ocupada"
kbfile '{"ctrl+x 6":"chat:stash"}'
install
check "ctrl+x 6 mantido, com aviso" '[ "$(keys67)" = "chat:stash settings:periodWeek" ] && grep -q "ctrl+x 6 já faz chat:stash; mantido" "$work/out"'

echo "atalho antigo do Workbench"
kbfile '{"ctrl+x 6":"settings:periodWeek"}'
install
check "6 na aba Testes, 7 no Workbench, com .bak" '[ "$(keys67)" = "settings:sortByTokens settings:periodWeek" ] && [ "$(baks)" = 1 ]'
check "diz o que mudou" 'grep -q "ctrl+x 6 agora abre a aba Testes; o Workbench passou para ctrl+x 7" "$work/out"'

echo "segunda execução"
before=$(sha1sum "$kb")
install
check "nada muda, sem .bak novo" '[ "$before" = "$(sha1sum "$kb")" ] && [ "$(baks)" = 1 ] && grep -q "nada mudou" "$work/out"'

echo "ctrl+x 7 do ec-spec"
kbfile '{"ctrl+x 6":"settings:periodWeek","ctrl+x 7":"settings:sortByTokens"}'
before=$(sha1sum "$kb")
install
check "6 e 7 intactos, sem .bak" '[ "$(keys67)" = "settings:periodWeek settings:sortByTokens" ] && [ "$before" = "$(sha1sum "$kb")" ] && [ "$(baks)" = 0 ]'
check "avisa e sugere --prune, uma vez" '[ "$(grep -c "ctrl+x 7" "$work/out")" = 1 ] && grep -q "rode com --prune" "$work/out"'

echo "ctrl+x 7 do ec-spec com --prune"
install --prune --yes
check "ec-spec fora, 6 na aba Testes, 7 no Workbench" '[ "$(keys67)" = "settings:sortByTokens settings:periodWeek" ] && [ "$(baks)" = 1 ]'

echo "ctrl+x 7 ocupado por outra coisa"
kbfile '{"ctrl+x 6":"settings:periodWeek","ctrl+x 7":"chat:stash"}'
install --prune --yes
check "6 e 7 intactos" '[ "$(keys67)" = "settings:periodWeek chat:stash" ] && [ "$(baks)" = 0 ]'
check "a mensagem da spec" 'grep -q "ctrl+x 7 está ocupado: o Workbench continua em ctrl+x 6 e a aba Testes fica sem atalho do prompt; libere ctrl+x 7 e rode de novo" "$work/out"'

echo "ec-spec depois da migração"
kbfile '{"ctrl+x 6":"settings:sortByTokens","ctrl+x 7":"settings:sortByTokens"}'
install
check "7 intacto, avisa e sugere --prune" '[ "$(keys67)" = "settings:sortByTokens settings:sortByTokens" ] && grep -q "ctrl+x 7 já faz settings:sortByTokens; mantido.*--prune" "$work/out" && [ "$(baks)" = 0 ]'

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

echo "qualidade.py (skill qualidade)"
qualidade_tests=$root/mods/ec-studio/skills/qualidade/tests
if ! command -v python3 > /dev/null; then
  no "python3 ausente: os testes do qualidade.py não rodaram"
elif python3 -m unittest discover -s "$qualidade_tests" -t "$qualidade_tests" > "$work/out" 2>&1; then
  ok "$(grep -E '^Ran [0-9]+ tests' "$work/out")"
else
  cat "$work/out"
  no "testes do qualidade.py"
fi

echo "descarte de arquivo novo com o git de verdade (change discard-intent-to-add)"
# Os mesmos comandos que o x da aba Git roda (hooks/git.ts, discardChange).
g=$work/ita
rm -rf "$g" && mkdir -p "$g"
ita() { git -C "$g" "$@"; }
# O que o mod roda leva --literal-pathspecs (hooks/git.ts, git(); change git-literal-pathspecs).
lit() { git -C "$g" --literal-pathspecs "$@"; }
ita init -q && ita -c user.name=t -c user.email=t@t commit -q --allow-empty -m i
printf 'em stage\n' > "$g/s.txt" && ita add s.txt
staged_before=$(ita diff --cached)
printf 'conteudo\n' > "$g/zerado.txt" && ita add -N zerado.txt
lit restore --worktree -- zerado.txt
check "o defeito: restore num ' A' deixa 0 byte" '[ "$(wc -c < "$g/zerado.txt")" = 0 ]'
lit rm -q -f -- zerado.txt
printf 'conteudo\n' > "$g/novo.txt" && ita add -N novo.txt
check "arquivo marcado com git add -N aparece como ' A'" '[ "$(ita status --porcelain=v1 -- novo.txt)" = " A novo.txt" ]'
lit rm -q -f -- novo.txt
check "arquivo marcado com git add -N: rm -f o apaga e tira do índice" '[ ! -e "$g/novo.txt" ] && [ -z "$(ita status --porcelain=v1 -- novo.txt)" ]'
check "o stage de outro arquivo não muda" '[ "$(ita diff --cached)" = "$staged_before" ]'
ita -c user.name=t -c user.email=t@t commit -q -m s
printf 'antigo\n' > "$g/antigo.txt" && ita add antigo.txt && ita -c user.name=t -c user.email=t@t commit -q -m a
mv "$g/antigo.txt" "$g/movido.txt" && ita add -N movido.txt
check "renomeação marcada com git add -N aparece como ' R'" 'ita status --porcelain=v1 | grep -qx " R antigo.txt -> movido.txt"'
lit rm -q -f -- movido.txt
check "renomeação marcada com git add -N: o novo apagado, o antigo como ' D'" '[ ! -e "$g/movido.txt" ] && [ "$(ita status --porcelain=v1)" = " D antigo.txt" ]'

echo "caminhos literais com o git de verdade (change git-literal-pathspecs)"
# Os mesmos argv que os testes de mods/ec-studio/tests/modal.test.tsx fixam
# ("Descartar arquivo com colchetes no nome" e seguintes): mantenha os dois iguais.
g=$work/literal
rm -rf "$g" && mkdir -p "$g"
ita init -q
printf 'v\n' > "$g/a1.txt" && printf 'w\n' > "$g/xy.ts" && printf 'z\n' > "$g/x*.ts"
ita add a1.txt xy.ts 'x*.ts' && ita -c user.name=t -c user.email=t@t commit -q -m i
printf 'edit\n' >> "$g/a1.txt"
printf 'n\n' > "$g/a[0-9].txt" && lit add -N -- 'a[0-9].txt'
lit rm -q -f -- 'a[0-9].txt'
check "descartar a[0-9].txt de git add -N apaga só ele" '[ ! -e "$g/a[0-9].txt" ] && [ "$(tail -n1 "$g/a1.txt")" = edit ] && [ "$(ita status --porcelain=v1)" = " M a1.txt" ]'
printf 'n\n' > "$g/a[0-9].txt" && lit add -- 'a[0-9].txt' && ita -c user.name=t -c user.email=t@t commit -q -m b
printf 'mudou\n' >> "$g/a[0-9].txt"
lit restore --worktree -- 'a[0-9].txt'
check "descartar a[0-9].txt rastreado restaura só ele" '[ "$(cat "$g/a[0-9].txt")" = n ] && [ "$(tail -n1 "$g/a1.txt")" = edit ] && [ "$(ita status --porcelain=v1)" = " M a1.txt" ]'
printf 'mx\n' >> "$g/x*.ts" && printf 'my\n' >> "$g/xy.ts"
lit add -- 'x*.ts'
check "stage de x*.ts põe só ele em stage" '[ "$(ita diff --cached --name-only)" = "x*.ts" ]'
lit restore --staged -- .
lit add -- .
check "add -- . ainda põe tudo em stage" '[ "$(ita diff --cached --name-only | wc -l)" = 3 ]'
lit restore --staged -- .
printf 'novo\nduas\n' > "$g/b[1].txt"
check "diff --no-index conta as linhas de b[1].txt" '[ "$(lit diff --no-index --numstat -- /dev/null "b[1].txt" | cut -f1,2)" = "$(printf "2\t0")" ]'

[ "$fails" -eq 0 ] && echo "✔ scripts ok" || { echo "✘ $fails falha(s)"; exit 1; }
