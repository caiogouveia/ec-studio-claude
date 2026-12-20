## Why

O cliente monta o pedido de uma vez só, sem ver o total com frete antes de fechar.

## What Changes

- Carrinho com subtotal e frete, em `POST /carrinho/total`.
- Frete fixo de R$ 24,90, grátis a partir de R$ 200.

## Capabilities

### New Capabilities
- `carrinho`: subtotal e frete do carrinho.

## Impact

`src/carrinho/` e `src/server.ts`.
