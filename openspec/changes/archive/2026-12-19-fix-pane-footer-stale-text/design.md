# Design

## Context

O painel docado (e o Workbench em `placement: 'full'`) é montado em `register.tsx`: um `Box` em coluna com `paddingBottom={FOOTER_ROWS}`, que tem a régua de cima, o corpo da aba e, por último, um `Box` em `position="absolute"`, no `top = offset + bodyRows - FOOTER_ROWS`, com `width={width}` e `height={FOOTER_ROWS}` (2). Dentro dele vai o `drawLegend` de `pane/chrome.tsx`: uma régua `'─'.repeat(width)` e a linha de teclas, que é uma fila de `Button` em NORMAL ou em CODE, cortada no fim.

O motor desenha o nó absoluto depois do corpo, por cima dele, mas não apaga a área do nó: só as células em que um `Text` escreve mudam. A régua escreve a largura toda e cobre a aba. A linha de teclas não escreve nos vãos entre as teclas (o `columnGap` de 2) nem depois da última; essas células guardam a linha da aba que está naquela posição da rolagem. A reprodução (tarefa 1.1) mostrou isso nos seis casos: `c: commit6 m: mensagemáss: pushnva: stage tudo` em CODE e `ctrl+x 1-5 abasr` em NORMAL. Isso só aparece quando a aba é mais alta que a janela: com a aba curta, a área do rodapé fica no `paddingBottom`, vazia.

Os testes do mod (`claude-code/testing`) montam a árvore de elementos e procuram nós por `key`; eles não compõem a tela em células. A prova visual do defeito e da correção precisa de uma sessão real no tmux, como a das capturas do vídeo.

## Goals / Non-Goals

**Goals:**
- As duas linhas do rodapé mostram só o rodapé, em qualquer altura de aba e rolagem, em NORMAL, em CODE, na doca a 46 colunas e mais, e no Workbench.
- Um teste do mod que falha hoje e passa depois.

**Non-Goals:**
- Mudar o texto, a ordem ou as cores do rodapé.
- Mexer no modo inline, na rolagem ou no `paddingBottom`.

## Decisions

### D1. Reproduzir antes de corrigir
A primeira tarefa reproduz o defeito numa sessão no tmux (aba Git com mais linhas que a janela, rolada até o fim, e `tmux capture-pane`). Ela grava a linha de teclas antes da correção para comparar depois. Se o defeito não aparecer como descrito no INTENT.md, a change para e volta ao usuário.

### D2. Uma camada de espaços sob o rodapé
O `Box` absoluto do rodapé passa a ter, como primeiro filho e no fluxo, uma camada com `FOOTER_ROWS` linhas de `' '.repeat(width)` (`key="footer-clear"`). O `drawLegend` vai num `Box` em `position="absolute"` no `top={0}`, com a mesma largura e altura, por cima dela.

A primeira versão fazia o contrário (a camada absoluta e a legenda no fluxo). Ela limpava as abas, mas a tarefa 2.3 mostrou um efeito colateral: com a aba rolada, abrir a ajuda (`0`) deixava as duas linhas do rodapé em branco, sem a régua e sem `0: fechar`. Com a camada no fluxo e a legenda absoluta, a ajuda mostra o rodapé, e limpo. Escrever espaço numa célula a apaga, como a régua `─` já faz com a aba. Assim as duas linhas ficam limpas qualquer que seja o tamanho da linha de teclas. A camada fica em `register.tsx`, junto do `Box` absoluto, porque é ele que sabe a largura e a posição; o `drawLegend` não muda e continua servindo ao modo inline.

A largura é a mesma `width` que o `Box` do rodapé já usa, a do painel que o motor entrega a cada desenho. Num redimensionamento o painel é desenhado de novo com a largura nova, e a camada acompanha. Com `width` 0, a camada fica vazia, como a régua. A camada tem só `Text`, sem `Button` nem `onPress`: os cliques e teclas continuam nos `Button` da legenda, que vêm depois.

Planos B, nesta ordem, se a tarefa 2.3 mostrar que a camada não limpa a linha:
1. Trocar o espaço por `\u00a0` (espaço sem quebra, largura 1) na camada e repetir a 2.3.
2. Se ainda falhar, tirar a camada e preencher a própria linha de teclas: um `Text` de espaços com `flexGrow={1}` no fim da linha (em NORMAL e em CODE), dentro do `drawLegend`. A régua já ocupa a largura toda.
3. Se os dois falharem, parar e levar ao usuário o que as capturas mostram.

Alternativa rejeitada: `backgroundColor` no `Box` do rodapé. Depende de o motor pintar o fundo de um `Box` (não está nos tipos do mod) e de uma cor igual à do fundo do terminal, que muda com o tema.

### D3. Teste estrutural e prova no tmux
Os testes do mod não compõem a tela, então o teste automático é estrutural. Um teste em `tests/pane.test.tsx` monta o painel docado com `scroll: { offset: 10, bodyRows: 12 }` e a aba Git com mais linhas que isso (o status de exemplo do arquivo mais commits suficientes), nas larguras 46, 47 e 80 (`bodyColumns`), e confere:
- que o nó `footer-clear` existe e o texto dele é `FOOTER_ROWS` linhas de `width` espaços;
- que ele vem antes da legenda dentro do `Box` do rodapé (o texto dele é o das duas linhas juntas: a árvore de teste junta as linhas de um `Box` e não guarda a `key` dos `Text`);
- que as teclas da legenda continuam lá e armadas (`key-down` com `hotkey` `j` e `key-help` com `0`), para a camada não tomar o lugar delas.

Hoje o nó não existe, então o teste falha por esse motivo, e é isso que a tarefa 2.1 confere na mensagem de falha. Se o plano B 2 de D2 for o usado, o teste passa a conferir o preenchimento da linha de teclas em vez da camada.

A prova de que a tela fica limpa é a captura no tmux (tarefas 1.1 e 2.3), com um critério objetivo sobre as duas linhas do rodapé, recortadas nas colunas do painel:
- a régua só tem `─`;
- em NORMAL, a linha de teclas é exatamente `ctrl+x 0 entrar · ctrl+x 1-5 abas`;
- em CODE e no Workbench, cada grupo da linha de teclas separado por dois ou mais espaços é uma tecla só (`x: rótulo`, sem outro `:`), o que pega os restos nos vãos entre teclas;
- não há hash nem trecho de mensagem de commit do projeto de demonstração.

Comparar a linha em duas posições de rolagem não serve: em CODE as teclas mudam com a linha do cursor, e isso é legítimo.

## Risks / Trade-offs

- **O motor não apagar a célula com espaço** → a tarefa do tmux mostra o defeito ainda lá. Mitigação: a régua `─` já prova que uma escrita cobre a aba; se o espaço for tratado de outro jeito, troca-se o espaço por um caractere invisível equivalente (`\u00a0`) e repete-se a captura.
- **Ordem de desenho entre irmãos absolutos** → se o motor desenhar a camada depois da legenda, ela apagaria as teclas. Mitigação: a camada é o primeiro filho e a legenda fica no fluxo; a captura no tmux confere que as teclas aparecem.
- **Cliques e teclas da legenda** → a camada só tem `Text`, sem `Button`, então não captura clique nem tecla. O teste confere que as teclas continuam armadas, e a 2.3 aperta teclas de verdade.
- **Caractere largo da aba por baixo** (CJK, emoji) → o motor compõe a tela em células e reescreve as duas células de um caractere largo quando uma delas muda. O projeto de demonstração tem acentos e ícones Nerd Font, que a 2.3 cobre; CJK fica sem prova.
- **Espaços no fim da linha numa seleção copiada** → a régua já escreve a linha toda; terminais costumam cortar espaços no fim ao copiar. Sem efeito prático.
