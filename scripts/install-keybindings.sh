#!/usr/bin/env bash
# Junta os atalhos (ctrl+x <dígito>) do ec-studio ao ~/.claude/keybindings.json
# desta máquina, sem apagar os que já estão lá. Se uma tecla já faz outra
# ação, avisa e mantém a sua.
#
#   scripts/install-keybindings.sh                 junta os atalhos do ec-studio
#   scripts/install-keybindings.sh --prune [--yes] tira os atalhos que eram só do ec-ide ou do ec-spec
#
# --prune tira só os pares tecla → ação que o ec-ide (307f2b2) ou o ec-spec
# (19e2dcb) instalavam e que o ec-studio não usa; os que o ec-studio herdou
# (ctrl+x 0 a 6) ficam. Lista o que vai sair e pergunta (s/N) antes de
# gravar; --yes não pergunta. Toda gravação guarda antes uma cópia
# keybindings.json.<data-hora>.bak.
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

# Os pares que só o ec-ide ou o ec-spec instalavam (contexto Global).
OLD_ONLY='{"ctrl+x 7":"settings:sortByTokens","ctrl+x 8":"modelPicker:decreaseEffort","ctrl+x 9":"modelPicker:increaseEffort"}'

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

if $prune; then
  if [ ! -f "$target" ]; then
    echo "Não há $target: nada a tirar."
    exit 0
  fi
  check_target
  gone=$(jq -r --argjson old "$OLD_ONLY" '
    [.bindings[]? | select(.context == "Global") | .bindings // {} | to_entries[]
     | select($old[.key] == .value) | "\(.key) → \(.value)"] | unique | .[]' "$target")
  # Uma tecla antiga ligada a outra ação é do usuário: fica, com aviso.
  jq -r --argjson old "$OLD_ONLY" '
    [.bindings[]? | select(.context == "Global") | .bindings // {} | to_entries[]
     | select($old[.key] != null and $old[.key] != .value)
     | "  ⚠ \(.key) faz \(.value), não o \($old[.key]) dos mods antigos: mantido"] | unique | .[]' "$target"
  if [ -z "$gone" ]; then
    echo "Nenhum atalho exclusivo do ec-ide ou do ec-spec em $target."
    exit 0
  fi
  echo "Atalhos exclusivos do ec-ide e do ec-spec que vão sair de $target:"
  echo "$gone" | sed 's/^/  /'
  if ! $yes; then
    read -r -p "Tirar? [s/N] " answer
    case "$answer" in s | S | sim | Sim) ;; *) echo "Nada mudou."; exit 0 ;; esac
  fi
  bak=$(backup)
  tmp=$(mktemp)
  jq --argjson old "$OLD_ONLY" '
    .bindings |= map(if .context == "Global"
      then .bindings |= with_entries(select($old[.key] != .value))
      else . end)' "$target" > "$tmp"
  cat "$tmp" > "$target" && rm -f "$tmp"
  echo "✔ Tirados. Cópia anterior em $bak."
  exit 0
fi

[ -f "$example" ] || { echo "Não achei $example" >&2; exit 1; }

if [ ! -f "$target" ]; then
  mkdir -p "$(dirname "$target")"
  cp "$example" "$target"
  echo "✔ $target criado com os atalhos do ec-studio."
  exit 0
fi
check_target

wanted=$(jq '[.bindings[] | select(.context == "Global") | .bindings] | add // {}' "$example")
missing=$(jq --argjson want "$wanted" '
  ([.bindings[]? | select(.context == "Global") | .bindings] | add // {}) as $have
  | [$want | to_entries[] | select($have[.key] == null)] | length' "$target")
jq -r --argjson want "$wanted" '
  ([.bindings[]? | select(.context == "Global") | .bindings] | add // {}) as $have
  | $want | to_entries[]
  | select($have[.key] != null and $have[.key] != .value)
  | "  ⚠ \(.key) já faz \($have[.key]); mantido (o \(.value) do ec-studio fica sem tecla)"' "$target"
if [ "$missing" -eq 0 ]; then
  echo "✔ Os atalhos do ec-studio já estão em $target: nada mudou."
  exit 0
fi

bak=$(backup)
tmp=$(mktemp)
jq --argjson want "$wanted" '
  if any(.bindings[]?; .context == "Global")
  then .bindings |= map(if .context == "Global" then .bindings = ($want + .bindings) else . end)
  else .bindings = ((.bindings // []) + [{ context: "Global", bindings: $want }])
  end' "$target" > "$tmp"
cat "$tmp" > "$target" && rm -f "$tmp"
echo "✔ Atalhos do ec-studio juntados em $target (cópia anterior em $bak)."
if [ "$(jq --argjson old "$OLD_ONLY" '[.bindings[]? | select(.context == "Global") | .bindings // {} | to_entries[] | select($old[.key] == .value)] | length' "$target")" -gt 0 ]; then
  echo "  Há atalhos exclusivos do ec-ide ou do ec-spec no arquivo: rode com --prune para tirá-los."
fi
echo "  O Claude Code relê o arquivo sozinho; se não pegar, reinicie."
