---
change: add-export
created: 2026-12-08
depends_on: []
issues: [1]
---

# Intent: exportar pedidos em CSV

## Pedido original

> o financeiro precisa baixar os pedidos do mês numa planilha

## Objetivo

Baixar os pedidos em CSV pela API, com filtro por período.

## Fora de escopo

- Excel e PDF.
- Agendamento de envio por e-mail.

## Critérios de sucesso

- `GET /pedidos/export.csv` devolve um CSV que abre certo numa planilha.
- O filtro `?de=&ate=` limita os pedidos ao período.
