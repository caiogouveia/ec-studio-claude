# Spec Delta

## MODIFIED Requirements

### Requirement: Rodapé de teclas
O rodapé SHALL ser uma régua `subtle` mais uma linha de teclas, presa ao fim do painel. Em NORMAL, mostra o atalho de entrar no CODE e os das abas. Em CODE, mostra só as teclas da aba e da sub-aba atuais, depois as comuns, e `0 ajuda` na ponta. As duas linhas do rodapé MUST mostrar só o rodapé em toda a largura do painel: quando a aba é mais alta que a janela e rola por baixo dele, nenhuma célula dessas linhas mostra texto da aba.

#### Scenario: CODE na aba Git
- **WHEN** o painel está em CODE na aba Git
- **THEN** o rodapé lista as teclas da aba Git, as comuns e termina em `0 ajuda`

#### Scenario: Aba mais alta que a janela, em CODE
- **WHEN** a aba Git tem mais linhas que a janela do painel e está rolada até o fim, com linhas da lista de commits atrás do rodapé
- **THEN** a régua do rodapé tem só `─` na largura do painel, e a linha de teclas tem só as teclas (até `0 ajuda`, ou até a última tecla que coube), com os vãos entre elas e o resto da linha em branco

#### Scenario: Aba mais alta que a janela, em NORMAL
- **WHEN** a mesma aba rolada está em NORMAL
- **THEN** a régua tem só `─` e a linha de teclas tem só o atalho de entrar e o das abas (até `abas`), com o resto em branco

#### Scenario: Workbench
- **WHEN** o Workbench está aberto em tela cheia com a aba mais alta que a janela e rolada até o fim
- **THEN** as duas linhas do rodapé também não têm texto da aba

#### Scenario: Largura do painel
- **WHEN** o painel muda de largura (o terminal é redimensionado, ou o Workbench abre)
- **THEN** a limpeza acompanha a nova largura, porque o rodapé é desenhado de novo com a largura que o motor entrega
