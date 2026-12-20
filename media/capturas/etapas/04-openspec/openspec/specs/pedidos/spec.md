# pedidos Specification

## Purpose
Os pedidos dos clientes, com o total calculado pelos preços do catálogo.

## Requirements
### Requirement: Criar pedido
O sistema SHALL criar um pedido com cliente e itens e calcular o total pelos preços do catálogo.

#### Scenario: Item com produto inexistente
- **WHEN** o pedido cita um produto que não existe
- **THEN** a criação falha e nenhum pedido é gravado
