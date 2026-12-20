## Why

Hoje o resumo de vendas é montado à mão, a partir da exportação de pedidos.

## What Changes

- Rota `GET /relatorios/mensal.csv` com o total do mês e os cinco produtos mais vendidos.

## Capabilities

### New Capabilities
- `relatorios`: relatório mensal de vendas.

## Impact

`src/relatorios/`, reaproveitando `paraCsv` da change `add-export`.
