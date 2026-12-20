# studio-pane-layout Specification

## Purpose

Define a linguagem visual e a distribuição das informações do painel único do ec-studio: régua, abas, rodapé e cores. Cobre também como o painel se recolhe, comunica estados vazios e erros, e se expande no Workbench de duas colunas em tela cheia.

## Requirements

### Requirement: Cores do tema e acentos
O painel e a status line SHALL pintar só com os nomes de cor do tema do Claude Code (`claude`, `subtle`, `text`, `inverseText`, `success`, `warning`, `error`) e três acentos: roxo para git e branch, azul para links, dependências e issues, e âmbar para revisão e avisos. Cada cor MUST ter um único papel. Trocar o tema do Claude Code repinta o painel na hora.

#### Scenario: Troca de tema
- **WHEN** a pessoa troca o tema do Claude Code com o painel aberto
- **THEN** o painel repinta com as cores do tema novo sem reabrir

### Requirement: Régua do cabeçalho
O cabeçalho SHALL ocupar uma linha: `──`, `ec-studio` em `claude`, a versão do `plugin.json` em `subtle` e a régua até a borda. Na ponta direita ficam a etiqueta de modo (`CODE` ou `INSERT`; nada em NORMAL), o botão de atualizar e o `[-]` de recolher.

#### Scenario: Painel em CODE
- **WHEN** o painel tem o teclado
- **THEN** a régua mostra `── ec-studio v<versão> ─── CODE ↻ [-]`

### Requirement: Linha das abas
Abaixo da régua, a linha das abas SHALL mostrar `1 Arq  2 Dif  3 Git  4 Spc  5 Prj  6 Tst`. Com largura de 60 colunas ou mais, mostra os rótulos longos (`Arquivos`, `Diffs`, `Git`, `Specs`, `Projeto`, `Testes`). A aba ativa usa `inverseText` sobre `claude`. Na aba Specs, uma segunda linha mostra as sub-abas `Changes  Detalhe  Docs  Deps  Issues`, e na aba Testes, `Execução  Cobertura  Lentos  Specs`, com a ativa destacada.

#### Scenario: Doca estreita
- **WHEN** o painel está na doca com 46 colunas
- **THEN** a linha das abas mostra `1 Arq  2 Dif  3 Git  4 Spc  5 Prj  6 Tst`

#### Scenario: Sub-abas da aba Testes
- **WHEN** a aba Testes está à mostra na sub-aba Cobertura
- **THEN** a segunda linha mostra `Execução  Cobertura  Lentos  Specs`, com `Cobertura` destacada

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

### Requirement: Recolher o painel
O `[-]`, a tecla `-` em CODE e o `/ec-studio` com o painel aberto SHALL fechar a doca, para a conversa ganhar a largura toda. Enquanto recolhido, a faixa acima do prompt mostra `── ec-studio [+] ctrl+x 0 abre`. O clique nela ou `ctrl+x 0` reabre o painel na mesma aba e com o mesmo cursor.

#### Scenario: Reabrir pela faixa
- **WHEN** o painel foi recolhido na aba Git com o cursor no terceiro arquivo e a pessoa clica no `[+]`
- **THEN** o painel reabre na aba Git com o cursor no terceiro arquivo

### Requirement: Abertura automática
O painel SHALL abrir sozinho ao iniciar a sessão quando o terminal tem 144 colunas ou mais, a menos que a pessoa o tenha recolhido nessa sessão. Abaixo disso, só abre por comando ou atalho.

#### Scenario: Terminal estreito
- **WHEN** a sessão começa num terminal de 120 colunas
- **THEN** o painel não abre sozinho, e a faixa recolhida aparece acima do prompt

### Requirement: Estados vazios e de erro
Quando um comando de que uma aba depende falha (`git`, `openspec`, `gh`, `hx`), a aba SHALL dizer:
- o que falhou;
- a causa provável (comando ausente, ou saída com erro e a primeira linha do stderr);
- a ação sugerida.

Uma lista vazia SHALL dizer por que está vazia e mostrar a tecla do próximo passo, quando houver. A falha de uma aba MUST NOT impedir as outras de funcionar.

#### Scenario: openspec ausente
- **WHEN** o CLI `openspec` não está no PATH e a pessoa abre a aba Specs
- **THEN** a aba diz que o `openspec` não foi encontrado e mostra `npm i -g @fission-ai/openspec`, e as abas Arquivos, Diffs, Git e Projeto funcionam

#### Scenario: Sem changes ativas
- **WHEN** a pasta tem `openspec/` sem changes ativas
- **THEN** a sub-aba Changes diz que não há changes ativas e mostra `n nova change`

### Requirement: Workbench em duas colunas
O Workbench SHALL abrir o ec-studio na janela inteira, com duas colunas: à esquerda, a lista da aba atual; à direita, o detalhe do item do cursor. O detalhe é o preview numerado do arquivo, o diff, o detalhe da change ou da issue, ou o documento. Ele abre por `/ec-workbench`, pela tecla `.` em CODE ou pelo atalho do prompt. Ele usa as mesmas abas, cursor, teclas e estado do painel da doca.

#### Scenario: Abrir o Workbench na aba Diffs
- **WHEN** a pessoa está em CODE na aba Diffs com o cursor em `src/a.ts` e tecla `.`
- **THEN** o Workbench ocupa a janela, com a lista de diffs à esquerda e o diff de `src/a.ts` à direita

#### Scenario: Cursor move o detalhe
- **WHEN** no Workbench a pessoa tecla `j`
- **THEN** o cursor desce na lista, e a coluna direita mostra o item novo

### Requirement: Sair do Workbench
`q`, `esc` ou `.` no Workbench SHALL fechá-lo e voltar à conversa, com o painel da doca na mesma aba e no mesmo cursor. Quando o Claude Code não dá a tela cheia (o pane chega com outra posição que não `full`), o Workbench MUST usar o espaço que recebeu, com as mesmas duas colunas. Com menos de 100 colunas, empilha lista e detalhe. A pessoa é avisada da adaptação.

#### Scenario: Fechar com esc
- **WHEN** a pessoa tecla `esc` no Workbench
- **THEN** a conversa volta a ocupar a janela, e o painel da doca está na mesma aba e cursor

#### Scenario: Terminal estreito
- **WHEN** o Workbench abre num terminal de 90 colunas
- **THEN** a lista aparece em cima e o detalhe embaixo

### Requirement: Recursos acessíveis por clique e teclado
Todo recurso do painel SHALL ser acessível pelo clique e pelo teclado em CODE, com o mesmo comportamento. Isso vale para os recursos que vêm do ec-ide, do ec-spec e do ec-studio do OpenCode.

#### Scenario: Stash pelo clique
- **WHEN** a pessoa clica em `stash` na aba Git
- **THEN** o efeito é o mesmo de teclar `w` em CODE
