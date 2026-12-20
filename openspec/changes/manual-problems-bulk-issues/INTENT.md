---
change: manual-problems-bulk-issues
created: 2026-12-19
depends_on: []
issues: []
---

# Intent: criar em lote as issues dos problemas do manual

## Pedido original

> adicione ao botao que importa as issues do manual, o comportamento de crialas no repo rremoto tambem

Respostas da entrevista (2026-12-19):

- Quais problemas: os que o filtro da lista mostra e ainda não têm issue (sem filtro, todos os que faltam).
- Confirmação: dois toques, com a contagem no rótulo armado.

Depois de implementado, testado num repositório de teste e publicado na 0.6.2, o pedido para esta change foi:

> pode abrir a change para registrar o i na spec

## Problema

A change `manual-problems-to-issues` (arquivada em 2026-12-19) criava as issues dos problemas do manual uma por vez, com rascunho, e deixou a criação em lote fora de escopo. Com 170 problemas, uma por vez é lento demais. A criação em lote já existe no código desde a 0.6.2, mas a spec `github-issues` não a descreve: a spec diz o contrário do que o painel faz.

## Objetivo

A spec `github-issues` descreve a criação em lote (tecla `i` e botão) como o painel a faz na 0.6.2, para que a spec e o código voltem a dizer a mesma coisa.

## Fora de escopo

- Mudar o comportamento da 0.6.2. Se a escrita da spec achar um defeito, ele vira outra change.
- Criação automática, sem os dois toques.
- Um limite de quantas issues por vez.

## Critérios de sucesso

- A spec `github-issues` tem requisitos e cenários para: o botão e a tecla `i`, os dois toques com a contagem, o que entra no lote (filtro e sem issue), a releitura das ligações antes de criar, o progresso, a parada no primeiro erro e o bloqueio quando as ligações não foram conferidas.
- O requisito de teclas da lista de problemas inclui o `i`.
- Cada cenário novo corresponde a um teste que já existe em `tests/spec.test.tsx`, ou a um teste que a change acrescenta.
- `openspec validate manual-problems-bulk-issues` passa.

## Premissas

- O código da 0.6.2 é a referência: a change descreve, não reprojeta.
- A tecla é `i` (o painel não usa maiúsculas, e o `i` estava livre na sub-aba Issues).
