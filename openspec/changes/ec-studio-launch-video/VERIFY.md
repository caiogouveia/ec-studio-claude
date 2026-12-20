# Verificação: ec-studio-launch-video

## Repositório de demonstração

**Existe:** `eusener/ec-studio-demo` (privado), criado em 2026-12-19 com a confirmação do usuário (tarefa 2.2). Ele deve ser apagado na tarefa 5.5, depois da aprovação do vídeo. Enquanto esta linha disser "Existe", o repositório está no GitHub.

- Push de `main`, `feature/cupons`, `fix/estoque` e das tags `v0.1.0` e `v0.2.0`.
- Issues: #1 "Exportar pedidos em CSV para o financeiro" (citada pela `add-export`), #2 "Frete do Norte está caro", #3 "Busca de produtos por nome".
- Para remontar o projeto local ligado a ele: `DEMO_REMOTE=https://github.com/eusener/ec-studio-demo.git bash media/capturas/demo.sh`.
- Issue ao vivo: cada captura completa apaga a anterior e publica uma nova pelo painel ("Cupom não vale com frete grátis"). A das capturas commitadas é a #7; as #4 a #6 foram apagadas.

## Capturas (tarefa 2.5)

- `node capturas/capturar.mjs` grava as 14 cenas de `cenas.json` numa sessão só: todas passaram pela varredura (o script não grava PNG sem passar) e pela conferência de `ec-studio v0.5.0` no painel (menos `chat-sem-painel`, com o painel recolhido). A versão 0.5.0 instalada tem a tag `ec-studio-v0.5.0` no remoto.
- As 14 PNG foram olhadas numa folha de contato: ícones, cores e recortes sem o cabeçalho da conta. Os textos das cenas (`shots/*.txt`, só o recorte) foram varridos de novo: nenhuma ocorrência.
- Defeito do painel visto nas capturas: quando a aba é mais alta que a tela, o rodapé não limpa a linha e fica com restos da lista por baixo. As cenas `git` e `git-merge` usam o recorte sem rodapé.

## Release (5.3) · 2026-12-19

- `gh release create ec-studio-v0.5.0 --verify-tag`: https://github.com/eusener/ec-studio-claude/releases/tag/ec-studio-v0.5.0
- Anexo `ec-studio-lancamento.mp4`, 11.523.248 bytes (o mesmo tamanho do `media/out/lancamento/final.mp4`).
- A tag continua em `ccee8638a8a222dbe0df3742c66f485e8053bc4a` no remoto (`git ls-remote`).
- Vídeo e pôster aprovados pelo usuário (5.2), com o pôster sem a legenda, a pedido dele.
