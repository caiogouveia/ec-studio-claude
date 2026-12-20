## Why

A sub-aba Issues lê no máximo 100 issues abertas, as criadas mais recentemente, e as lista pela data de atualização. Num repositório com 170 issues abertas a partir do manual técnico, isso esconde justamente as mais antigas, que são as Críticas e as de Alta, e enche a tela de issues de urgência Baixa. A urgência já está nos rótulos que o próprio mod cria (`Crítica`, `Alta`, `Média`, `Baixa`), mas a lista não a usa.

## What Changes

- A sub-aba Issues passa a ler até 1000 issues abertas, em vez de 100. Acima disso, ficam as 1000 criadas mais recentemente, a lista continua cortada, com o aviso `mostrando 1000 de mais de 1000 · o abrir no navegador`.
- **BREAKING (comportamento)**: a ordem da lista deixa de ser só pela data. As issues são agrupadas pela urgência do rótulo (Crítica, Alta, Média, Baixa, depois as sem urgência) e, dentro de cada grupo, vão da atualizada mais recentemente para a mais antiga.
- Cada grupo ganha uma linha de título, `Crítica · 2`, que o cursor pula. Sem nenhuma issue com rótulo de urgência, não aparece título nenhum, e a lista fica como hoje.
- O filtro, o cursor, os botões da issue do cursor e a coluna do Workbench seguem a nova ordem.
- O corte acima de 1000 passa a ser descrito como é: as 1000 criadas mais recentemente (o `gh` devolve pela criação; a spec dizia "atualizadas").

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `github-issues`: a ordem da lista ("Sub-aba Issues na aba Specs") e o limite de leitura ("Fonte das issues é o gh do usuário"), mais um requisito novo para os grupos de urgência.

## Impact

- `mods/ec-studio/hooks/issues/gh.ts`: `MAX_ISSUES` de 100 para 1000, tempo da consulta, ordenação.
- `mods/ec-studio/hooks/issues/pane.tsx`: títulos dos grupos, aviso da lista cortada.
- `mods/ec-studio/hooks/issues/manual-problems.ts`: a lista de urgências passa a servir também à ordenação das issues.
- Testes do mod (`tests/spec.test.tsx` ou um arquivo novo) e o README do mod.
- Uma consulta de 1000 issues é paginada pelo `gh` (10 páginas de 100) e leva mais tempo; o tempo limite da chamada sobe.
