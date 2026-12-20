---
change: manual-problems-urgency-labels
created: 2026-12-20
depends_on: []
issues: []
---

# Intent: rótulo de urgência nas issues dos problemas do manual

## Pedido original

> ajuste para criar as issue com a tag de gravidade junto com a origem, ex: hoje elas estao sendo criadas somente com Manual Tecnico, seria importante alem da atual ter Critica, alta etc

O ajuste foi implementado e publicado na 0.6.3, e as 18 issues já criadas no `ec-studio-claude` ganharam o rótulo da sua urgência. Depois disso, o pedido para esta change foi:

> pode abrir a change para registrar os rótulos na spec

## Problema

Desde a 0.6.3, cada issue de um problema do manual sai com dois rótulos: `manual-tecnico` e o da urgência (`Crítica`, `Alta`, `Média` ou `Baixa`). A spec `github-issues` ainda diz que a issue sai só com `manual-tecnico`, e a spec e o código discordam.

## Objetivo

A spec `github-issues` descreve os dois rótulos como a 0.6.3 os aplica, para que a spec e o código voltem a dizer a mesma coisa.

## Fora de escopo

- Mudar o comportamento da 0.6.3. Se a escrita da spec achar um defeito, ele vira outra change.
- Rotular issues antigas pelo painel. As 18 do `ec-studio-claude` foram rotuladas à mão, uma vez.
- Ler o rótulo de urgência de volta: as ligações continuam vindo só do rótulo `manual-tecnico` e da marca.

## Critérios de sucesso

- A spec tem um requisito para o rótulo de urgência: os quatro nomes, as cores e as descrições, a criação quando falta, a comparação sem caixa, a falha ao criar.
- Os requisitos que hoje citam só `manual-tecnico` ao criar uma issue de problema (publicar pelo `a`, criar em lote pelo `i`) passam a citar os dois rótulos.
- Cada cenário novo ou alterado corresponde a um teste em `tests/spec.test.tsx`, que já existe ou que a change acrescenta.
- `openspec validate manual-problems-urgency-labels` passa.

## Premissas

- O código da 0.6.3 é a referência: a change descreve, não reprojeta.
- Os nomes dos rótulos são as palavras do manual, com acento e maiúscula inicial.
