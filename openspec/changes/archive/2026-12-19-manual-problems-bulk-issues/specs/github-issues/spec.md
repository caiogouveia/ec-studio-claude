## MODIFIED Requirements

### Requirement: Teclas da lista de problemas do manual
Na lista de problemas do manual, em CODE, SHALL valer: `j`/`k` andam, `a` abre e publica a issue do problema, `i` cria as issues dos problemas visíveis sem issue (dois toques), `o` abre a página do módulo, `f` filtra, `r` relê o manual e as issues ligadas, e `m` ou `h` voltam às issues. O rodapé e a ajuda MUST listar essas teclas.

#### Scenario: Rodapé da lista
- **WHEN** a pessoa está na lista de problemas
- **THEN** o rodapé mostra `a`, `o`, `f` e `m`

#### Scenario: i na ajuda
- **WHEN** a pessoa abre a ajuda (`0`) na lista de problemas
- **THEN** a ajuda lista `i` como `cria as issues dos problemas visíveis sem issue (dois toques)`

## ADDED Requirements

### Requirement: Botão de criar as issues em lote
Sob o título da lista de problemas do manual, o painel SHALL mostrar um botão que conta os problemas visíveis sem issue, e armar `i`. Visíveis são os que o filtro atual mostra; sem filtro, todos. O rótulo é `criar as issues dos <n> problemas sem issue`, ou `criar a issue do problema sem issue` com um só, e com filtro acrescenta ` do filtro`.

#### Scenario: Sem filtro
- **WHEN** a lista mostra 8 problemas e um deles já tem issue
- **THEN** o botão diz `criar as issues dos 7 problemas sem issue`

#### Scenario: Com filtro de um só
- **WHEN** o filtro `Crítica` mostra 2 problemas e um deles já tem issue
- **THEN** o botão diz `criar a issue do problema sem issue do filtro`

#### Scenario: Todos com issue
- **WHEN** todos os problemas visíveis já têm issue
- **THEN** não há botão nem `i`

### Requirement: Botão escondido sem conferir as ligações
O botão e o `i` MUST NOT aparecer enquanto as issues com o rótulo `manual-tecnico` não estiverem conferidas: leitura em andamento, leitura que falhou, ou mais de 500 issues com o rótulo. A lista continua mostrando o aviso que já mostrava. Durante a criação de um lote, o botão e o `i` também somem, e um `i` nesse intervalo MUST NOT começar outro lote.

#### Scenario: Leitura falhou
- **WHEN** a leitura das issues com o rótulo falhou com `HTTP 502`
- **THEN** não há botão nem `i`, e nenhum `gh issue create` roda

#### Scenario: Leitura em andamento
- **WHEN** a lista acabou de abrir e a leitura das issues com o rótulo ainda não respondeu
- **THEN** não há botão nem `i`

#### Scenario: Mais de 500 com o rótulo
- **WHEN** a leitura traz 501 issues com o rótulo
- **THEN** não há botão nem `i`

#### Scenario: i durante um lote
- **WHEN** um lote está criando a primeira de duas issues e a pessoa tecla `i`
- **THEN** nenhum outro lote começa, e saem só as duas issues do primeiro

### Requirement: Confirmação do lote
O primeiro toque (`i` ou o botão) SHALL armar o botão como `criar <n> issues em <repo>? i de novo` (`criar 1 issue em <repo>? i de novo` com um só), sem criar nada. Só um segundo toque em até 5 segundos cria. Passados os 5 segundos, o botão volta ao rótulo normal e o próximo toque só arma de novo. Qualquer outra tecla entre os dois toques MUST desarmar. Se a contagem mudar entre os toques (outro filtro, releitura), o segundo toque arma a contagem nova em vez de criar.

#### Scenario: Primeiro toque
- **WHEN** a pessoa tecla `i` com 1 problema visível sem issue em `acme/app`
- **THEN** o botão diz `criar 1 issue em acme/app? i de novo`, e nenhum `gh issue create` roda

#### Scenario: Outra tecla no meio
- **WHEN** a pessoa tecla `i`, depois `j`, depois `i`
- **THEN** nada é criado, e o botão volta a estar armado

#### Scenario: Segundo toque tarde demais
- **WHEN** a pessoa tecla `i` e só tecla `i` de novo 6 segundos depois
- **THEN** nada é criado, e o botão está armado de novo

#### Scenario: Contagem mudou entre os toques
- **WHEN** a pessoa tecla `i` com 7 problemas sem issue, filtra por `Crítica` (1 sem issue) e tecla `i`
- **THEN** nada é criado, e o botão diz `criar 1 issue em acme/app? i de novo`

### Requirement: Criação do lote
No segundo toque, o painel SHALL reler as issues com o rótulo `manual-tecnico` antes de criar, mostrando `conferindo as issues já criadas…`. Se a releitura não puder conferir as ligações, nada é criado, e o painel avisa com o mesmo texto que o `a` usa nesse caso (`não consegui conferir as issues já criadas: r tenta de novo`, ou o dos 500). O lote é o que estiver visível e sem issue depois da releitura. As issues MUST sair uma por uma, na ordem da lista, com o título, o corpo, o rótulo e a marca do rascunho que `a` monta, sem abrir o campo. O rótulo é criado uma vez, se faltar, como no `a`. Cada issue criada é ligada ao seu problema na hora. No fim, o painel diz `<n> issues criadas` (ou `1 issue criada`) e relê a lista de issues e as ligações. Fechar ou recolher o painel não interrompe o lote.

#### Scenario: Lote com filtro
- **WHEN** o filtro `Crítica` deixa visível só um crítico sem issue e a pessoa tecla `i` duas vezes
- **THEN** sai uma issue com o texto do problema como título, a marca no fim do corpo e o rótulo `manual-tecnico`; o problema mostra o número dela; o botão some

#### Scenario: Lote sem filtro
- **WHEN** nenhum dos 8 problemas tem issue e a pessoa toca o botão duas vezes
- **THEN** saem 8 issues na ordem da lista, o rótulo é criado uma vez, e o painel diz `8 issues criadas`

#### Scenario: Ligado por outra pessoa entre os toques
- **WHEN** entre os dois toques outra pessoa cria a issue de um dos problemas do lote
- **THEN** a releitura do segundo toque tira esse problema do lote, e ele não ganha uma segunda issue

#### Scenario: Releitura falha no segundo toque
- **WHEN** as ligações estavam conferidas no primeiro toque e a releitura do segundo falha com `HTTP 502`
- **THEN** nada é criado, e o painel diz `não consegui conferir as issues já criadas: r tenta de novo`

#### Scenario: Progresso
- **WHEN** um lote de 2 está criando a primeira issue
- **THEN** a lista mostra `criando 1 de 2…`, e a linha some quando o lote termina

### Requirement: Parada no primeiro erro
Se o `gh` falhar ao criar o rótulo ou uma issue do lote, o painel SHALL parar e dizer `parou em <k> de <n>: gh: <primeira linha do erro>`. As issues já criadas continuam ligadas aos seus problemas, e as que faltam MUST NOT ser tentadas. Um corpo acima de 65 536 caracteres menos a marca também para o lote, com `parou em <k> de <n>: o corpo passa de <limite> caracteres`.

#### Scenario: Falha na terceira
- **WHEN** num lote de 8 o `gh` falha na terceira com `HTTP 403: rate limit`
- **THEN** o painel diz `parou em 3 de 8: gh: HTTP 403: rate limit`, duas issues ficam criadas e ligadas, e as outras cinco não são tentadas

#### Scenario: Falha ao criar o rótulo
- **WHEN** o repositório não tem o rótulo e `gh label create` falha com `HTTP 403: Resource not accessible`
- **THEN** o painel diz `parou em 1 de <n>: gh: HTTP 403: Resource not accessible`, e nenhuma issue é criada

#### Scenario: Corpo acima do limite
- **WHEN** o segundo problema de um lote de 2 tem um texto de 70 000 caracteres
- **THEN** a primeira issue sai, e o painel diz `parou em 2 de 2: o corpo passa de <limite> caracteres`
