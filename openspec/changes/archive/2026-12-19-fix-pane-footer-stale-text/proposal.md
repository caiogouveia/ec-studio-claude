# Proposal

## Why

Na doca e no Workbench, o rodapé de teclas é desenhado em posição absoluta por cima da aba, que rola por baixo dele. A linha de teclas só escreve as próprias letras. Quando a aba é mais alta que a janela do painel, o resto dessa linha continua mostrando a linha da aba que está embaixo, e o rodapé aparece com restos de texto (na aba Git, pedaços da lista de commits depois de `0 ajuda`). O defeito apareceu nas capturas do vídeo de lançamento, que tiveram de cortar o rodapé.

## What Changes

- O rodapé passa a cobrir as suas duas linhas por inteiro, na largura do painel, antes de desenhar a régua e as teclas. Nenhuma célula das duas linhas fica com texto da aba.
- Um teste do mod cobre o rodapé com a aba mais alta que a janela.
- Nada muda no que o rodapé diz, nas teclas, nas cores, na rolagem nem no modo inline.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `studio-pane-layout`: o requisito "Rodapé de teclas" passa a dizer que as duas linhas do rodapé mostram só o rodapé, mesmo com a aba rolando por baixo.

## Impact

- `mods/ec-studio/hooks/register.tsx`: o `Box` absoluto do rodapé ganha a camada que limpa as duas linhas. O `drawLegend` (`pane/chrome.tsx`) não muda, salvo no plano B do design.
- `mods/ec-studio/tests/pane.test.tsx`: um teste do rodapé com a aba mais alta que a janela.
- Sai numa versão patch do ec-studio pelo `scripts/release.sh`.
