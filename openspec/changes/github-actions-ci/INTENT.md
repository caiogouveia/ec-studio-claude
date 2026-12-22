---
change: github-actions-ci
created: 2026-12-22
depends_on: [macos-support]
issues: []
---

# Intent: CI no GitHub Actions

## Pedido original

> 4. Sem CI no GitHub: não há .github/, então os testes dependem de alguém rodar o script de release.

## Problema

Os testes só rodam quando alguém publica pelo `scripts/release.sh`, na máquina dessa pessoa. Um push ou pull request quebrado não avisa ninguém, e as falhas do macOS passaram despercebidas.

## Objetivo

Todo push no `main` e todo pull request roda, no Linux e no macOS, as mesmas conferências do release.

## Fora de escopo

- Publicar versões pelo CI.
- Proteger o branch `main` (configuração do repositório, feita pelo dono).
- Testar contra versões futuras do Claude Code (change `mod-api-compat`).

## Critérios de sucesso

- Um pull request com um teste quebrado fica vermelho.
- O CI não usa segredo nem login do Claude.
- O CI e o release rodam as mesmas conferências, a partir de um só lugar.

## Premissas e restrições

- Conferido no macOS: `claude plugin validate` e `claude plugin test` rodam sem login, com um HOME vazio. No Linux, falta conferir no primeiro run.
- Depende da `macos-support`: sem ela, o job do macOS falha.
- Este clone aponta para um fork (`caiogouveia/ec-studio-claude`, de `eusener/ec-studio-claude`). Num fork, o dono precisa habilitar o Actions.
