## Why

O financeiro copia os pedidos à mão da API para uma planilha todo fim de mês.

## What Changes

- Função `paraCsv` que transforma pedidos em CSV, com escape de vírgulas e aspas.
- Rota `GET /pedidos/export.csv`, com filtro opcional por período (`?de=&ate=`).

## Capabilities

### Modified Capabilities
- `pedidos`: exportação em CSV.

## Impact

`src/pedidos/` e o README.
