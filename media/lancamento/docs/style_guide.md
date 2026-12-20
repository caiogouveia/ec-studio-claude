# Guia de estilo: lançamento do ec-studio

Sem vídeo de referência: o estilo vem do próprio painel (design D4 da change `ec-studio-launch-video`).
As cores abaixo foram lidas dos pixels de `assets/shots/changes.png` e `assets/shots/detalhe.png`
(histograma de cores; as duas dão os mesmos valores).

## Ritmo

Cerca de 124 bpm. Uma tela nova a cada 2 a 4 s (de 1 a 2 compassos). Os cortes caem nos tempos fortes.
As trocas de aba do painel são cortes secos no tempo, como no painel de verdade, onde a aba troca
sem transição. O cartão final fica parado por pelo menos 1,5 s, e os títulos param 1 compasso para serem lidos.

## Movimento

- **Doca:** o painel entra pela direita ao lado do chat, como a doca do Claude Code (mola `snappy`
  com pouca sobra). É o gesto que abre o filme.
- **Zoom:** em escala logarítmica (`s = a * (b / a) ** p`) para dentro da linha que importa: o rótulo
  armado, a previsão de merge, a barra de tarefas. O recorte final de texto que precisa ser lido deixa
  a célula com pelo menos 26 px de altura. As capturas têm células de 18 × 40 px (escala 2), então a
  escala da captura no quadro precisa ser de pelo menos 0,65: cabem no máximo 41 linhas e 164 colunas.
  O painel inteiro (39 linhas) cabe legível a 0,69. A tela inteira (45 linhas, Workbench e chat) cabe
  só a 0,6 e entra como ambiente; o que nela precisa ser lido vem num recorte com zoom.
- **Cursor:** o destaque do cursor (`❯` e o fundo da linha) é o "foco" da tomada; a câmera vai até ele.
- **Saídas:** a tela sai pelo corte; nada some em fade.
- **Movimento assinatura:** a doca abrindo e, no fim, recolhendo, com a frase final no lugar dela.

## Composição

Fundo do terminal em todo o quadro, sem gradiente e sem moldura de janela. A captura ocupa o quadro
como tela, recortada no painel (71 colunas) ou na tela inteira (Workbench e chat). As legendas ficam
alinhadas à esquerda numa margem de 96 px, no terço de baixo, sobre um bloco do fundo que cobre a
captura por trás. Nada de cards flutuantes nem sombras.

## Cor e textura

| Uso | Hex | De onde |
|---|---|---|
| Fundo | `#17141f` | fundo do terminal, 90% dos pixels das capturas |
| Texto | `#ffffff` | texto em negrito do painel |
| Texto secundário | `#4e4e4e` | separadores e rótulos apagados |
| **Destaque (único)** | `#d78787` | o coral do ec-studio: aba ativa, cabeçalho, botões de dois toques |
| Verde do painel | `#87d787` | `executar`, `commit` (só dentro das capturas) |
| Azul do painel | `#afd7ff` | barra de tarefas (só dentro das capturas) |

O coral é o único destaque dos elementos do filme (legendas, sublinhados, cartão final). O verde e o
azul aparecem só porque estão nas telas. Sem grão e sem brilho.

## Tipo em movimento

- Títulos e legendas: **Inter Display Bold** (`fonts/display.ttf`), em português, frases curtas
  (até 6 palavras). Altura de x de pelo menos 22 px no quadro de 1080 (corpo de ~42 px para cima).
- Tudo o que é interface: **JetBrainsMono Nerd Font Mono** (`fonts/ui.ttf`, `ui-bold.ttf`), a fonte das capturas.
- As legendas entram palavra por palavra, de baixo, em mola, no tempo; saem no corte.
- O comando de instalação no cartão final vai na fonte de interface, com o `claude` em coral.

## Fazer / não fazer

- Fazer: aproximar a linha que a legenda cita até a célula ficar legível no celular.
- Fazer: cortar a troca de aba no tempo forte, como o painel faz.
- Fazer: usar só capturas de `assets/shots/` e recortes delas.
- Não fazer: tela inventada, botão redesenhado ou texto escrito por cima da interface.
- Não fazer: título centralizado sobre gradiente, fade em tudo, brilho na interface.
- Não fazer: segunda cor de destaque nas legendas.
