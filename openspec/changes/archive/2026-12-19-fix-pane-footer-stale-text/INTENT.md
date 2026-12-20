---
change: fix-pane-footer-stale-text
created: 2026-12-19
depends_on: []
issues: []
---

# Intent: rodapé do painel sem restos da aba

## Pedido original

> poddddddddddddddddddddddddddddde abrir

Era a resposta a esta oferta, feita no fim da change `ec-studio-launch-video`: "Um bug do mod continua em aberto, fora desta change: quando a aba do painel é mais alta que a tela, o rodapé mostra texto antigo. No vídeo contornei isso com um recorte sem o rodapé. Se quiser, abro uma change para corrigir."

## Problema

Na doca (e no Workbench em tela cheia), o rodapé de teclas fica em posição absoluta nas duas últimas linhas da janela do painel, por cima da aba, que rola por baixo dele. Ele só escreve as próprias letras: a régua `─` ocupa a linha toda, mas a linha de teclas termina onde acabam as teclas. Quando a aba é mais alta que a janela, as células que a linha de teclas não escreve continuam mostrando a linha da aba que está embaixo. Nas capturas do vídeo de lançamento, o rodapé da aba Git aparecia com pedaços da lista de commits depois de `0 ajuda`, e as cenas do Git e do merge tiveram que ser recortadas sem o rodapé.

## Objetivo

As duas linhas do rodapé mostram só o rodapé: a régua e as teclas, e nada da aba, em qualquer altura de aba, posição de rolagem, modo (NORMAL ou CODE) e largura do painel.

## Fora de escopo

- Mudar o que o rodapé diz, a ordem das teclas ou as cores.
- Mudar a rolagem da aba ou o `paddingBottom` que mantém as últimas linhas da aba livres.
- O modo inline (o rodapé fica no fluxo, depois da aba, e não tem o defeito).
- Refazer as capturas ou o vídeo de lançamento.

## Critérios de sucesso

- Numa sessão real no tmux, com a aba Git mais alta que a janela e rolada até o fim, as duas linhas do rodapé não têm nenhum texto da aba (nem hash, nem mensagem de commit), em NORMAL e em CODE, nas duas larguras de painel da tarefa 1.1 e no Workbench. Esta é a prova de que a tela fica limpa: os testes do mod montam a árvore de elementos e não compõem a tela em células.
- Um teste do mod falha no código de hoje e passa com a correção. Ele é estrutural: confere que a camada que limpa o rodapé está lá, na largura do painel, antes da legenda, e que as teclas continuam armadas. Ele protege contra a camada sumir num refactor; não substitui a prova no tmux.
- `claude plugin test` e `claude plugin validate` passam depois da última edição de código, e o `check-docs` continua batendo.
- A correção sai numa versão patch do ec-studio, publicada pelo `scripts/release.sh` com a confirmação do usuário (o script sobe a versão no `plugin.json`, cria a tag e faz o push).

## Premissas

- A causa é a sobreposição descrita acima: o motor não limpa as células que um nó em posição absoluta não escreve. A tarefa de reprodução confirma isso antes da correção.
- Escrever espaços numa célula a apaga no motor de render do Claude Code, como a régua `─` já apaga a aba por baixo dela. Isso só se confirma depois do código escrito (tarefa 2.3); se falhar, o design tem dois planos B, e se os dois falharem a change para e volta ao usuário.
- O motor desenha os filhos de um `Box` na ordem em que aparecem, como já faz com o corpo da aba e o rodapé absoluto que vem depois dele.
