---
change: fix-pane-footer-stale-text
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-19

- [x] **[importante]** (tasks.md 2.1, design.md D3) O teste só confere que o nó `footer-clear` existe, e esse nó é a própria correção: ele não prova que a tela fica limpa. Aceita-se um teste estrutural, com a prova real só no tmux?
  - Elephant: sim. Os testes do mod montam a árvore de elementos e não compõem a tela em células, então nenhum teste automático do mod vê a tela. O teste fica estrutural e protege contra a camada sumir num refactor; ele também confere que as teclas continuam armadas e testa três larguras. A prova da tela é a captura no tmux, agora com critério objetivo. Artefatos atualizados: `INTENT.md` (critérios de sucesso), `design.md` (D3), `tasks.md` (2.1 confere o motivo da falha).
- [x] **[importante]** (tasks.md 1.1 e 2.3) Os passos do tmux não são executáveis sem contexto: como invocar o demo, que tamanho de terminal, como rolar até o fim, como abrir o Workbench, onde gravar, e o que conta como "em branco"?
  - Elephant: a 1.1 agora dá os comandos (`bash media/capturas/demo.sh`, `tmux -L rodape new-session -x 160|120 -y 24`, `ctrl+x 0`, `ctrl+x 3`, `j` até o fim, `Escape`, `ctrl+x 6`, `tmux capture-pane -p -J`), a pasta das capturas e o critério: as duas linhas do rodapé não contêm hash nem trecho de mensagem de commit do demo (lista do `git log`), a régua só tem `─` e a linha de teclas só tem espaços depois da última tecla. Com 24 linhas, a aba Git do demo é mais alta que a janela. Artefato atualizado: `tasks.md` (1.1 e 2.3).
- [x] **[importante]** (spec.md) O cenário cobria só as colunas depois de `0 ajuda`: faltava a régua, o NORMAL (que termina em `abas`) e o caso em que `0 ajuda` não cabe.
  - Elephant: os cenários agora separam CODE e NORMAL, citam a régua (só `─` na largura do painel) e o fim da linha de teclas como `0 ajuda`, `abas` ou a última tecla que coube. Artefato atualizado: `specs/studio-pane-layout/spec.md`.
- [x] **[importante]** (design.md D2) A correção depende de o espaço apagar a célula e da ordem de desenho entre irmãos. Se nem o espaço nem o `\u00a0` funcionarem, qual é o plano?
  - Elephant: D2 agora tem os planos B em ordem: `\u00a0`; depois preencher a própria linha de teclas com um `Text` de espaços com `flexGrow` no `drawLegend`; se nada funcionar, parar e levar ao usuário. A ordem de desenho é a mesma em que o corpo da aba e o rodapé já funcionam hoje (premissa no INTENT.md), e a 2.3 confere que as teclas aparecem. Artefatos atualizados: `design.md` (D2), `INTENT.md` (premissas), `tasks.md` (2.3).
- [x] **[importante]** (design.md D2, spec.md) Qual é a largura da camada? E com o painel redimensionado, com largura 0 ou com caracteres largos por baixo?
  - Elephant: é a mesma `width` do `Box` do rodapé, a do painel que o motor entrega a cada desenho; num redimensionamento o painel é desenhado de novo. Com 0, a camada fica vazia, como a régua. Os caracteres largos estão nos riscos: o demo cobre acentos e ícones, CJK fica sem prova. Ganhou um cenário "Largura do painel", e o teste usa três larguras. Artefatos atualizados: `design.md` (D2, D3, riscos), `specs/studio-pane-layout/spec.md`.
- [x] **[importante]** (tasks.md 2.3) "As teclas continuam respondendo" era vago: qual tecla, que resultado, e como clicar no tmux?
  - Elephant: a 2.3 agora usa só teclas, que o tmux manda sem ambiguidade: em CODE, `0` troca a ponta para `0 fechar` e de volta, e `k` move o cursor. O clique saiu: a camada só tem `Text`, sem `Button`, e o teste confere que os botões da legenda continuam lá. Artefatos atualizados: `tasks.md` (2.3), `design.md` (riscos).
- [x] **[menor]** (INTENT.md, design.md D2) A premissa do espaço podia ser testada já na 1.1, antes do código?
  - Elephant: não sem escrever código: a 1.1 roda o mod publicado. A régua `─` já mostra que uma escrita cobre a aba, e os planos B dão o caminho se a premissa falhar. Nada mudou.
- [x] **[menor]** (tasks.md 1.1) O que fazer se o defeito aparecer só em alguns casos?
  - Elephant: anotar em quais e seguir, porque a correção vale para todos; parar só se não aparecer em nenhum. Artefato atualizado: `tasks.md` (1.1).
- [x] **[menor]** (tasks.md 3.1 e 3.2) Faltavam o que fazer se o `check-docs` falhar, o momento da confirmação e a validação depois da última edição.
  - Elephant: a 3.1 diz o que fazer em cada caso de falha; a 3.2 pede a confirmação depois de mostrar as capturas de antes e depois; a nova 2.4 roda `test` e `validate` depois da última edição de código. Artefato atualizado: `tasks.md`.
- [x] **[menor]** (INTENT.md, proposal.md) A publicação da versão patch não estava no INTENT.md. Ela é esperada? E quem sobe a versão?
  - Elephant: é o caminho de publicação do mod (o README manda publicar pelo `release.sh`), e agora está nos critérios de sucesso, com a confirmação do usuário. O script sobe a versão no `plugin.json`, commita, cria a tag e faz o push; o mod não tem CHANGELOG. Artefatos atualizados: `INTENT.md`, `tasks.md` (3.2).
- [x] **[menor]** (proposal.md, design.md) A proposta citava `chrome.tsx` como impactado, e o design decide por `register.tsx`.
  - Elephant: o Impact agora cita `register.tsx` e diz que o `drawLegend` só muda no plano B. Artefato atualizado: `proposal.md`.
- [x] **[menor]** (design.md D2) Os espaços da camada entram numa seleção copiada?
  - Elephant: a régua já escreve a linha toda, e terminais cortam os espaços no fim ao copiar; sem efeito prático. Registrado nos riscos de `design.md`.
