#!/usr/bin/env bash
# demo.sh: monta do zero o projeto de demonstração "loja" que as capturas do vídeo mostram.
#
#   bash capturas/demo.sh [pasta]        (padrão: /tmp/ec-studio-demo/loja)
#
# Tudo é fictício e fixo: autor, e-mails .invalid, datas. Rodar duas vezes dá os mesmos commits (mesmos
# hashes). O projeto sai com histórico, tags, três ramos, stage, mudança fora do stage, arquivo novo e um
# stash; o OpenSpec com specs, uma change arquivada e duas ativas (add-export pela metade, com revisão
# aberta e a issue #1; add-relatorios dependendo dela); e o manual_tecnico com 3 módulos, um desatualizado.
# Com DEMO_REMOTE (ex.: git@github.com:eusener/ec-studio-demo.git) o origin aponta para lá e o main
# rastreia origin/main, sem push.
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ETAPAS="$AQUI/etapas"
MANUAL_PY="$AQUI/../../mods/ec-studio/skills/manual-tecnico/scripts/manual.py"
DESTINO="${1:-/tmp/ec-studio-demo/loja}"

case "$DESTINO" in /tmp/*) ;; *) echo "demo.sh: o destino precisa ficar em /tmp" >&2; exit 1 ;; esac
rm -rf "$DESTINO"
mkdir -p "$DESTINO"
cd "$DESTINO"

export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export GIT_AUTHOR_NAME="Ana Lima" GIT_AUTHOR_EMAIL="ana@loja.invalid"
export GIT_COMMITTER_NAME="Ana Lima" GIT_COMMITTER_EMAIL="ana@loja.invalid"

quando() { export GIT_AUTHOR_DATE="$1T10:00:00-03:00" GIT_COMMITTER_DATE="$1T10:00:00-03:00"; }
etapa() { cp -r "$ETAPAS/$1/." .; }
commitar() { quando "$1"; git add -A; git commit -q --no-gpg-sign -m "$2"; }

git init -q -b main
git config user.name "Ana Lima"
git config user.email "ana@loja.invalid"
git config commit.gpgsign false

etapa 01-inicio;    commitar 2026-11-03 "chore: projeto inicial"
etapa 02-catalogo;  commitar 2026-11-05 "feat(catalogo): produtos e rotas do catálogo"
etapa 03-pedidos;   commitar 2026-11-10 "feat(pedidos): criar e listar pedidos"
quando 2026-11-10;  git tag -a v0.1.0 -m "v0.1.0"
etapa 04-openspec;  commitar 2026-11-14 "docs(openspec): specs de catálogo e pedidos"
etapa 05-carrinho;  commitar 2026-11-24 "feat(carrinho): carrinho com frete fixo"

# O manual é analisado no commit do carrinho; o frete por região depois o deixa desatualizado.
base="$(git rev-parse --short HEAD)"
etapa 06-manual
sed -i "s/{{BASE}}/$base/g" manual_tecnico/dados/modulos.json
python3 "$MANUAL_PY" indice >/dev/null
sed -i -E "s#[0-9]{2}/[0-9]{2}/[0-9]{4}#01/12/2026#g" manual_tecnico/index.html
commitar 2026-12-01 "docs: manual técnico com 3 módulos"

etapa 07-frete;     commitar 2026-12-04 "feat(frete): frete pela região do CEP"
quando 2026-12-04;  git tag -a v0.2.0 -m "v0.2.0"

git switch -q -c feature/cupons
etapa 10-cupom;       commitar 2026-12-05 "feat(carrinho): cupom de desconto"
etapa 11-cupom-teste; commitar 2026-12-06 "test(carrinho): cupons"
git switch -q main

etapa 08-propostas; commitar 2026-12-08 "docs(openspec): propostas add-export e add-relatorios"
etapa 09-csv;       commitar 2026-12-10 "feat(pedidos): paraCsv com escape de campos"

git switch -q -c fix/estoque
etapa 12-estoque;   commitar 2026-12-11 "fix(catalogo): consulta de estoque"
git switch -q main

# Um stash, um arquivo no stage, uma mudança fora dele e um arquivo novo.
quando 2026-12-12
etapa estado/stash; git stash push -q -m "wip: ordenar o catálogo por preço"
etapa estado/staged; git add README.md
etapa estado/unstaged
etapa estado/untracked

if [ -n "${DEMO_REMOTE:-}" ]; then
  git remote add origin "$DEMO_REMOTE"
  git config branch.main.remote origin
  git config branch.main.merge refs/heads/main
fi

echo "projeto de demonstração em $DESTINO ($(git rev-parse --short HEAD))"
