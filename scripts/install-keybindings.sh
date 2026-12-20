#!/usr/bin/env bash
# Junta os atalhos (ctrl+x <dígito>) do ec-studio ao ~/.claude/keybindings.json
# desta máquina, sem apagar os que já estão lá. Se uma tecla já faz outra
# ação, avisa e mantém a sua.
#
#   scripts/install-keybindings.sh                 junta os atalhos do ec-studio
#   scripts/install-keybindings.sh --prune [--yes] antes, tira os atalhos que eram só do ec-ide ou do ec-spec
#
# Na ordem: (1) com --prune, tira os pares tecla → ação que o ec-ide (307f2b2)
# ou o ec-spec (19e2dcb) instalavam e o ec-studio não usa, listando-os e
# perguntando (s/N) antes; --yes não pergunta; (2) migra o ctrl+x 6 antigo do
# Workbench: com ctrl+x 7 livre, ctrl+x 6 passa à aba Testes e ctrl+x 7 ao
# Workbench; (3) junta os atalhos que faltam. Grava uma vez só, guardando
# antes uma cópia keybindings.json.<data-hora>.bak; sem mudança, não grava.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
prune=false yes=false
for arg in "$@"; do
  case "$arg" in
    --prune) prune=true ;;
    --yes) yes=true ;;
    -h | --help) sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Argumento desconhecido: $arg" >&2; exit 1 ;;
  esac
done
target=${CLAUDE_CONFIG_DIR:-$HOME/.claude}/keybindings.json
example=$root/mods/ec-studio/keybindings.example.json
command -v jq > /dev/null || { echo "Precisa do jq." >&2; exit 1; }
[ -f "$example" ] || { echo "Não achei $example" >&2; exit 1; }

# Os pares que só o ec-ide ou o ec-spec instalavam (contexto Global).
OLD_ONLY='{"ctrl+x 7":"settings:sortByTokens","ctrl+x 8":"modelPicker:decreaseEffort","ctrl+x 9":"modelPicker:increaseEffort"}'
# O Workbench usava ctrl+x 6 até a aba Testes (change testing-tab, D7).
OLD_WORKBENCH=settings:periodWeek
wanted=$(jq -c '[.bindings[] | select(.context == "Global") | .bindings] | add // {}' "$example")
tests_action=$(jq -r '.["ctrl+x 6"]' <<< "$wanted")

# Uma cópia com data e hora: duas gravações seguidas não se sobrescrevem.
backup() {
  local stamp bak
  stamp=$(date +%Y%m%d-%H%M%S)
  bak=$target.$stamp.bak
  local n=1
  while [ -e "$bak" ]; do bak=$target.$stamp-$n.bak; n=$((n + 1)); done
  cp "$target" "$bak"
  echo "$bak"
}

check_target() {
  if ! jq empty "$target" 2> /dev/null; then
    echo "✘ $target não é JSON válido: nada foi gravado. Corrija o arquivo e rode de novo." >&2
    exit 1
  fi
  if [ ! -w "$target" ]; then
    echo "✘ $target é só de leitura: nada foi gravado." >&2
    exit 1
  fi
}

if [ ! -f "$target" ]; then
  mkdir -p "$(dirname "$target")"
  cp "$example" "$target"
  echo "✔ $target criado com os atalhos do ec-studio."
  exit 0
fi
check_target

# Os atalhos globais, juntos (vários blocos Global contam como um).
have() { jq -c '[.bindings[]? | select(.context == "Global") | .bindings // {}] | add // {}' <<< "$1"; }
# Troca ou tira (valor null) uma tecla em todos os blocos Global.
set_key() {
  jq --arg k "$2" --argjson v "$3" '
    if any(.bindings[]?; .context == "Global")
    then .bindings |= map(if .context == "Global"
      then (if $v == null then .bindings |= del(.[$k]) else .bindings[$k] = $v end)
      else . end)
    else .bindings = ((.bindings // []) + [{ context: "Global", bindings: { ($k): $v } }])
    end' <<< "$1"
}

doc=$(cat "$target")
changed=false

# ── 1. --prune: os pares que eram só dos mods antigos ──
if $prune; then
  gone=$(jq -r --argjson old "$OLD_ONLY" '
    [.bindings[]? | select(.context == "Global") | .bindings // {} | to_entries[]
     | select($old[.key] == .value) | "\(.key) → \(.value)"] | unique | .[]' <<< "$doc")
  # Uma tecla antiga ligada a outra ação é do usuário: fica, com aviso. A do
  # próprio ec-studio (ctrl+x 7 no Workbench) não é aviso.
  jq -r --argjson old "$OLD_ONLY" --argjson want "$wanted" '
    [.bindings[]? | select(.context == "Global") | .bindings // {} | to_entries[]
     | select($old[.key] != null and $old[.key] != .value and $want[.key] != .value)
     | "  ⚠ \(.key) faz \(.value), não o \($old[.key]) dos mods antigos: mantido"] | unique | .[]' <<< "$doc"
  if [ -z "$gone" ]; then
    echo "Nenhum atalho exclusivo do ec-ide ou do ec-spec em $target."
  else
    echo "Atalhos exclusivos do ec-ide e do ec-spec que vão sair de $target:"
    echo "$gone" | sed 's/^/  /'
    if ! $yes; then
      read -r -p "Tirar? [s/N] " answer
      case "$answer" in s | S | sim | Sim) ;; *) echo "Nada mudou."; exit 0 ;; esac
    fi
    doc=$(jq --argjson old "$OLD_ONLY" '
      .bindings |= map(if .context == "Global"
        then .bindings |= with_entries(select($old[.key] != .value))
        else . end)' <<< "$doc")
    changed=true
  fi
fi

# ── 2. O ctrl+x 6 antigo do Workbench ──
# Teclas cujo conflito a migração já explicou: a junção não repete o aviso.
explained='[]'
now=$(have "$doc")
six=$(jq -r '.["ctrl+x 6"] // ""' <<< "$now")
seven=$(jq -r '.["ctrl+x 7"] // ""' <<< "$now")
if [ "$six" = "$OLD_WORKBENCH" ]; then
  if [ -z "$seven" ]; then
    doc=$(set_key "$doc" "ctrl+x 6" "\"$tests_action\"")
    doc=$(set_key "$doc" "ctrl+x 7" "\"$OLD_WORKBENCH\"")
    changed=true
    echo "  ctrl+x 6 agora abre a aba Testes; o Workbench passou para ctrl+x 7"
  elif [ "$(jq -r --arg v "$seven" '.["ctrl+x 7"] == $v' <<< "$OLD_ONLY")" = true ]; then
    echo "  ⚠ ctrl+x 7 ainda é o atalho do ec-spec ($seven): rode com --prune para o Workbench passar a ele; até lá o Workbench continua em ctrl+x 6 e a aba Testes fica sem atalho do prompt"
    explained='["ctrl+x 6","ctrl+x 7"]'
  else
    echo "  ⚠ ctrl+x 7 está ocupado: o Workbench continua em ctrl+x 6 e a aba Testes fica sem atalho do prompt; libere ctrl+x 7 e rode de novo"
    explained='["ctrl+x 6","ctrl+x 7"]'
  fi
fi

# ── 3. A junção dos que faltam ──
now=$(have "$doc")
jq -r --argjson want "$wanted" --argjson old "$OLD_ONLY" --argjson told "$explained" '
  . as $have | $want | to_entries[]
  | select($have[.key] != null and $have[.key] != .value and ((.key | IN($told[])) | not))
  | "  ⚠ \(.key) já faz \($have[.key]); mantido (o \(.value) do ec-studio fica sem tecla)"
    + (if $old[.key] == $have[.key] then " — é do ec-spec: rode com --prune" else "" end)' <<< "$now"
missing=$(jq -c --argjson want "$wanted" '. as $have | $want | with_entries(select($have[.key] == null))' <<< "$now")
if [ "$missing" != "{}" ]; then
  doc=$(jq --argjson add "$missing" '
    if any(.bindings[]?; .context == "Global")
    then .bindings |= map(if .context == "Global" then .bindings = ($add + .bindings) else . end)
    else .bindings = ((.bindings // []) + [{ context: "Global", bindings: $add }])
    end' <<< "$doc")
  changed=true
fi

if ! $changed; then
  echo "✔ Os atalhos do ec-studio já estão em $target: nada mudou."
  exit 0
fi

bak=$(backup)
tmp=$(mktemp)
printf '%s\n' "$doc" | jq . > "$tmp"
cat "$tmp" > "$target" && rm -f "$tmp"
echo "✔ Atalhos do ec-studio gravados em $target (cópia anterior em $bak)."
if [ "$(jq --argjson old "$OLD_ONLY" '[.bindings[]? | select(.context == "Global") | .bindings // {} | to_entries[] | select($old[.key] == .value)] | length' "$target")" -gt 0 ]; then
  echo "  Há atalhos exclusivos do ec-ide ou do ec-spec no arquivo: rode com --prune para tirá-los."
fi
echo "  O Claude Code relê o arquivo sozinho; se não pegar, reinicie."
