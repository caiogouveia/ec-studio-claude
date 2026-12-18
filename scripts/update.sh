#!/usr/bin/env bash
# Em qualquer máquina: traz a última versão do ec-studio.
#
#   scripts/update.sh            atualiza o marketplace e o plugin ec-studio
#   scripts/update.sh --migrate  troca o ec-ide e o ec-spec pelo ec-studio
#
# --migrate, nesta ordem, conferindo o estado antes de cada passo (rodar de
# novo não muda nada):
#   1. adiciona o marketplace e instala o ec-studio; se falhar, para aqui e os
#      mods antigos e o keybindings.json ficam como estavam;
#   2. desinstala o ec-ide e o ec-spec e remove os marketplaces deles;
#   3. junta os atalhos do ec-studio e tira os que eram só dos mods antigos
#      (install-keybindings.sh e --prune), com cópia .bak de cada gravação.
set -euo pipefail

MARKETPLACE=ec-studio
REPO=eusener/ec-studio-claude
PLUGIN=ec-studio@$MARKETPLACE
root=$(cd "$(dirname "$0")/.." && pwd)
command -v jq > /dev/null || { echo "Precisa do jq." >&2; exit 1; }

migrate=false
for arg in "$@"; do
  case "$arg" in
    --migrate) migrate=true ;;
    -h | --help) sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Argumento desconhecido: $arg" >&2; exit 1 ;;
  esac
done

has_marketplace() { claude plugin marketplace list --json | jq -e --arg m "$1" '.[] | select(.name == $m)' > /dev/null; }
has_plugin() { claude plugin list --json | jq -e --arg p "$1" '.[] | select(.id == $p)' > /dev/null; }

if $migrate; then
  # 1. O novo antes de tirar os antigos: a máquina nunca fica sem painel.
  if ! has_marketplace "$MARKETPLACE"; then
    claude plugin marketplace add "$REPO" || { echo "✘ Não consegui adicionar o marketplace $REPO: nada mais mudou." >&2; exit 1; }
  fi
  if ! has_plugin "$PLUGIN"; then
    claude plugin install "$PLUGIN" || { echo "✘ Não consegui instalar o $PLUGIN: os mods antigos e os atalhos ficaram como estavam." >&2; exit 1; }
    echo "✔ $PLUGIN instalado."
  fi
  # 2. Os antigos.
  for old in ec-ide ec-spec; do
    if has_plugin "$old@$old"; then
      claude plugin uninstall "$old@$old"
      echo "✔ $old@$old desinstalado."
    fi
    if has_marketplace "$old"; then
      claude plugin marketplace remove "$old"
    fi
  done
  # 3. Os atalhos: primeiro os do ec-studio, depois a poda.
  "$root/scripts/install-keybindings.sh"
  "$root/scripts/install-keybindings.sh" --prune --yes
  echo "✔ Migração feita. Troque as referências ec-spec:* por ec-studio:* nos seus prompts e configurações."
  echo "✔ Reinicie o Claude Code (ou rode /reload-plugins) para usar."
  exit 0
fi

if ! has_plugin "$PLUGIN"; then
  echo "O $PLUGIN não está instalado nesta máquina. Para instalar:"
  echo "  claude plugin marketplace add $REPO"
  echo "  claude plugin install $PLUGIN"
  if has_plugin ec-ide@ec-ide || has_plugin ec-spec@ec-spec; then
    echo "Com o ec-ide ou o ec-spec instalados, use: scripts/update.sh --migrate"
  fi
  exit 1
fi
claude plugin marketplace update "$MARKETPLACE"
claude plugin update "$PLUGIN"
echo "✔ Reinicie o Claude Code (ou rode /reload-plugins) para usar."
