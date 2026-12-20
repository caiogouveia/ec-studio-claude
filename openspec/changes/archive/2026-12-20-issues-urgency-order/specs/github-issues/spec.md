## MODIFIED Requirements

### Requirement: Sub-aba Issues na aba Specs
A aba Specs SHALL ter uma sub-aba Issues, alcançável por `[` / `]` como as demais e pelo clique no rótulo. Ela lista as issues abertas do repositório do projeto, agrupadas pela urgência (requisito "Grupos de urgência na lista de issues") e, dentro de cada grupo, da atualizada mais recentemente para a mais antiga; com a mesma data de atualização, a de número maior vem antes. Cada linha mostra o número, o título cortado na largura do painel e as labels da issue.

#### Scenario: Repositório com issues abertas
- **WHEN** o repositório do projeto tem as issues #3 e #7 abertas, nenhuma com rótulo de urgência, e a #7 foi atualizada por último, e a pessoa abre a sub-aba Issues
- **THEN** o painel lista `#7` e depois `#3`, com seus títulos, sem linha de título de grupo

#### Scenario: Nenhuma issue aberta
- **WHEN** o repositório não tem issues abertas
- **THEN** a sub-aba diz que não há issues abertas no `<dono>/<repo>` e mostra `o abrir no navegador`

### Requirement: Fonte das issues é o gh do usuário
O painel MUST obter e alterar as issues só pelo CLI `gh`, com a autenticação que a pessoa já tem. Ele MUST NOT pedir, guardar ou ler tokens próprios. As consultas MUST rodar fora do caminho de desenho do painel e trazer no máximo 1000 issues, pedindo 1001 ao `gh` para saber se há mais. Quando há mais, o painel fica com as 1000 que o `gh` devolve primeiro, que são as criadas mais recentemente, ordena só essas pela urgência, e a lista avisa que está cortada. Issues mais antigas, de qualquer urgência, podem ficar fora; o aviso leva ao navegador, onde estão todas. Uma consulta que falha ou passa do tempo limite segue o requisito "Estados sem acesso ao GitHub": a lista anterior continua à mostra, com o erro.

#### Scenario: Mais de 1000 issues
- **WHEN** o repositório tem mais de 1000 issues abertas
- **THEN** a sub-aba mostra as 1000 criadas mais recentemente, agrupadas pela urgência, e, depois da última issue, a linha `mostrando 1000 de mais de 1000 · o abrir no navegador`; uma issue `Crítica` mais antiga que essas 1000 não aparece

#### Scenario: Exatamente 1000 issues
- **WHEN** o repositório tem 1000 issues abertas
- **THEN** a sub-aba lista as 1000 e não mostra o aviso de lista cortada

#### Scenario: Mais de 100 issues
- **WHEN** o repositório tem 170 issues abertas
- **THEN** a sub-aba lista as 170 e não mostra o aviso de lista cortada

## ADDED Requirements

### Requirement: Grupos de urgência na lista de issues
A urgência de uma issue SHALL vir dos seus rótulos `Crítica`, `Alta`, `Média` e `Baixa`, comparados sem diferença de maiúsculas e com o Unicode em NFC (sem acento, como `Critica`, não conta), em qualquer issue, tenha ela o rótulo `manual-tecnico` ou não. Uma issue com mais de um desses rótulos vale pela urgência mais alta.

A lista MUST mostrar as issues nesta ordem de grupos: Crítica, Alta, Média, Baixa e, por último, as sem rótulo de urgência. Cada grupo com alguma issue começa por uma linha de título com a urgência e a quantidade de issues do grupo (`Crítica · 2`); o grupo das sem urgência tem o título `sem urgência · <n>`. Quando nenhuma das issues à mostra (depois do filtro) tem rótulo de urgência, a lista MUST NOT mostrar títulos de grupo; um grupo sem nenhuma issue à mostra não tem título. As linhas de título MUST NOT receber o cursor: `j`/`k` e `g` andam só pelas issues, na ordem da lista. O cursor continua preso ao número da issue: se uma releitura a muda de grupo, ele vai junto com ela. A coluna de lista do Workbench mostra a mesma ordem e os mesmos títulos.

#### Scenario: Ordem pela urgência
- **WHEN** as issues abertas são #10 `Baixa` (atualizada por último), #4 `Alta`, #2 `Crítica`, #30 sem rótulo de urgência e #5 `Alta` (atualizada depois da #4)
- **THEN** a lista mostra `Crítica · 1`, #2, `Alta · 2`, #5, #4, `Baixa · 1`, #10, `sem urgência · 1`, #30

#### Scenario: Cursor pula os títulos
- **WHEN** o cursor está na última issue do grupo Crítica e a pessoa tecla `j`
- **THEN** o cursor vai à primeira issue do grupo Alta

#### Scenario: Dois rótulos de urgência
- **WHEN** uma issue tem os rótulos `Baixa` e `alta`
- **THEN** ela aparece no grupo Alta

#### Scenario: Filtro com grupos
- **WHEN** a pessoa filtra por um texto que só issues dos grupos Alta e Baixa contêm
- **THEN** a lista mostra só os títulos `Alta` e `Baixa`, cada um com a quantidade de issues que passaram no filtro

#### Scenario: Filtro só com issues sem urgência
- **WHEN** a pessoa filtra por um texto que só issues sem rótulo de urgência contêm
- **THEN** a lista mostra essas issues sem nenhum título de grupo

#### Scenario: Workbench na sub-aba Issues
- **WHEN** a pessoa abre o Workbench na sub-aba Issues, com issues `Alta` e `Baixa`
- **THEN** a coluna da lista mostra `Alta · <n>` e as issues Alta antes de `Baixa · <n>` e das issues Baixa, e a coluna direita mostra a issue do cursor

#### Scenario: Issue que não veio do manual
- **WHEN** uma issue aberta à mão no GitHub tem o rótulo `Crítica`, sem `manual-tecnico`
- **THEN** ela aparece no grupo Crítica
