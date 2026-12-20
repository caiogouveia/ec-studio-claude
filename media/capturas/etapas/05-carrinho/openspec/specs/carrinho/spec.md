# carrinho Specification

## Purpose
O carrinho de compras, com subtotal e frete.

## Requirements
### Requirement: Frete grátis
O sistema SHALL zerar o frete quando o subtotal for de R$ 200 ou mais.

#### Scenario: Subtotal alto
- **WHEN** o carrinho soma R$ 250
- **THEN** o total é igual ao subtotal
