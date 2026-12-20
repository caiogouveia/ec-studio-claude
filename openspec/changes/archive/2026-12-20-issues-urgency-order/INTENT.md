---
change: issues-urgency-order
created: 2026-12-20
depends_on: []
issues: []
---

# Intent: issues pela criticidade, todas à mostra

## Pedido original

> na verdade o defeito real é que nem todas as issues sao exibidas e elas nao tem o rotulo de importancia, critica, alta ...

> sim, põe os rótulos, liste oela criticidade as issues  e abre a change

## Problema

O repositório tem 170 issues abertas, quase todas abertas a partir dos problemas do manual técnico. A sub-aba Issues lê só as 100 criadas mais recentemente e as ordena pela data de atualização, então as duas Críticas (#2, #3) e as 20 de Alta, que foram as primeiras criadas, ficam fora da lista. Quem abre a sub-aba vê dezenas de issues de urgência Baixa e nenhuma das que mais importam.

Os rótulos de urgência que faltavam em 81 issues já foram postos à mão, fora desta change.

## Objetivo

A sub-aba Issues mostra todas as issues abertas, das mais críticas para as menos críticas.

## Fora de escopo

- Pôr ou corrigir rótulos de urgência em issues existentes (feito à mão, uma vez).
- Mudar a lista de problemas do manual (`m`), que já segue a urgência.
- Paginação, rolagem virtual ou outra forma de desenhar listas longas.
- Filtro por urgência além do filtro de texto que já existe.
- Issues fechadas.

## Critérios de sucesso

- Num repositório com 170 issues abertas, a sub-aba lista as 170, sem o aviso de lista cortada.
- As issues com rótulo `Crítica` vêm primeiro, depois `Alta`, `Média`, `Baixa` e, por fim, as sem rótulo de urgência; dentro de cada grupo, da atualizada mais recentemente para a mais antiga.
- Cada grupo tem uma linha de título com a urgência e a contagem.
- `j`/`k`, o filtro, o cursor e o Workbench seguem a nova ordem.

## Premissas e restrições

- A urgência de uma issue vem só dos rótulos `Crítica`, `Alta`, `Média` e `Baixa`, os mesmos que o mod cria; vale para qualquer issue, não só as do manual.
- "Todas" tem um teto, porque uma consulta do `gh` precisa terminar num tempo razoável e o painel desenha cada linha; acima dele, a lista continua avisando que está cortada.
