## ADDED Requirements
### Requirement: Exportar pedidos em CSV
O sistema SHALL devolver os pedidos em CSV em `GET /pedidos/export.csv`, com cabeçalho e uma linha por pedido.

#### Scenario: Cliente com vírgula no nome
- **WHEN** um pedido tem o cliente `Silva, "Zé"`
- **THEN** o campo sai entre aspas, com as aspas internas dobradas

### Requirement: Filtro por período
O sistema SHALL aceitar `de` e `ate` (datas ISO, inclusivas) e exportar só os pedidos criados nesse período.

#### Scenario: Só dezembro
- **WHEN** alguém pede `/pedidos/export.csv?de=2026-12-01&ate=2026-12-31`
- **THEN** só os pedidos de dezembro aparecem no CSV
