# catalogo Specification

## Purpose
Os produtos da loja, com preço e estoque, consultados pela API.

## Requirements
### Requirement: Listar produtos
O sistema SHALL devolver todos os produtos com nome, preço e estoque em GET /produtos.

#### Scenario: Produto inexistente
- **WHEN** alguém pede GET /produtos/99
- **THEN** a API responde 404 com a mensagem de produto não encontrado
