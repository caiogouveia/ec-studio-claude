## Context

Os pedidos ficam em memória, em `src/pedidos/pedidos.ts`, e a API é Express.

## Decisions

- **CSV escrito à mão.** Quatro colunas não justificam uma dependência nova.
- **Período pelo `criadoEm`.** As datas `de` e `ate` são ISO e inclusivas.

## Risks / Trade-offs

- Muitos pedidos num CSV só → a resposta cresce; aceitável no volume de hoje.
