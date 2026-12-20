## MODIFIED Requirements

### Requirement: Criação do lote
No segundo toque, o painel SHALL reler as issues com o rótulo `manual-tecnico` antes de criar, mostrando `conferindo as issues já criadas…`. Se a releitura não puder conferir as ligações, nada é criado, e o painel avisa com o mesmo texto que o `a` usa nesse caso (`não consegui conferir as issues já criadas: r tenta de novo`, ou o dos 500). O lote é o que estiver visível e sem issue depois da releitura. As issues MUST sair uma por uma, na ordem da lista, com o título, o corpo, os rótulos e a marca do rascunho que `a` monta, sem abrir o campo. Entre o fim de um problema (issue criada e ligada, ou ligada pela releitura) e o começo do seguinte, o lote MUST esperar 2 segundos; o primeiro problema não espera. Cada rótulo (`manual-tecnico` e o de cada urgência do lote) é criado uma vez, se faltar, como no `a`. Cada issue criada é ligada ao seu problema na hora. No fim, o painel diz `<n> issues criadas` (ou `1 issue criada`) e relê a lista de issues e as ligações. Fechar ou recolher o painel não interrompe o lote.

#### Scenario: Lote com filtro
- **WHEN** o filtro `Crítica` deixa visível só um crítico sem issue e a pessoa tecla `i` duas vezes
- **THEN** sai uma issue com o texto do problema como título, a marca no fim do corpo e os rótulos `manual-tecnico` e `Crítica`; o problema mostra o número dela; o botão some

#### Scenario: Lote sem filtro
- **WHEN** nenhum dos 8 problemas tem issue e a pessoa toca o botão duas vezes
- **THEN** saem 8 issues na ordem da lista, cada uma com `manual-tecnico` e o rótulo da sua urgência; cada um dos cinco rótulos é criado uma vez; e o painel diz `8 issues criadas`

#### Scenario: Ligado por outra pessoa entre os toques
- **WHEN** entre os dois toques outra pessoa cria a issue de um dos problemas do lote
- **THEN** a releitura do segundo toque tira esse problema do lote, e ele não ganha uma segunda issue

#### Scenario: Releitura falha no segundo toque
- **WHEN** as ligações estavam conferidas no primeiro toque e a releitura do segundo falha com `HTTP 502`
- **THEN** nada é criado, e o painel diz `não consegui conferir as issues já criadas: r tenta de novo`

#### Scenario: Progresso
- **WHEN** um lote de 2 está criando a primeira issue
- **THEN** a lista mostra `criando 1 de 2…`, e a linha some quando o lote termina

#### Scenario: Espera entre as issues
- **WHEN** um lote de 2 acabou de criar e ligar a primeira issue
- **THEN** a lista mostra `criando 2 de 2…`, a segunda issue não é pedida ao GitHub antes de passarem 2 segundos, e é pedida logo depois deles

### Requirement: Parada no primeiro erro
Se o `gh` falhar ao criar o rótulo ou uma issue do lote por um motivo que não é o limite do GitHub (requisito "Limite do GitHub no lote"), o painel SHALL parar e dizer `parou em <k> de <n>: gh: <primeira linha do erro>`. As issues já criadas continuam ligadas aos seus problemas, e as que faltam MUST NOT ser tentadas. Um corpo acima de 65 536 caracteres menos a marca também para o lote, com `parou em <k> de <n>: o corpo passa de <limite> caracteres`.

#### Scenario: Falha na terceira
- **WHEN** num lote de 8 o `gh` falha na terceira com `HTTP 422: Validation Failed`
- **THEN** o painel diz `parou em 3 de 8: gh: HTTP 422: Validation Failed`, duas issues ficam criadas e ligadas, e as outras cinco não são tentadas

#### Scenario: Falha ao criar o rótulo
- **WHEN** o repositório não tem o rótulo e `gh label create` falha com `HTTP 403: Resource not accessible`
- **THEN** o painel diz `parou em 1 de <n>: gh: HTTP 403: Resource not accessible`, e nenhuma issue é criada

#### Scenario: Corpo acima do limite
- **WHEN** o segundo problema de um lote de 2 tem um texto de 70 000 caracteres
- **THEN** a primeira issue sai, e o painel diz `parou em 2 de 2: o corpo passa de <limite> caracteres`

## ADDED Requirements

### Requirement: Limite do GitHub no lote
Quando a criação de um rótulo ou de uma issue do lote esbarrar no limite do GitHub, o lote SHALL esperar 60 segundos e refazer o mesmo problema (rótulos e issue), até 3 repetições por problema. Limite é: o `gh` não responder no prazo do painel, ou sair com um erro que fala em `timeout`, `timed out`, `rate limit`, `submitted too quickly` ou `HTTP 429`. Os outros erros seguem "Parada no primeiro erro", também numa repetição.

#### Scenario: Limite e depois sucesso
- **WHEN** num lote de 8 a terceira issue falha com `HTTP 403: You have exceeded a secondary rate limit`, e a repetição cria a issue
- **THEN** nenhum `gh issue create` roda nos 60 segundos seguintes, saem as 8 issues, e o painel diz `8 issues criadas`

#### Scenario: Tempo esgotado sem a issue
- **WHEN** o `gh issue create` da terceira não responde no prazo, e a issue não aparece nem na busca do título nem na releitura das ligações
- **THEN** o lote espera 60 segundos e cria a terceira de novo

#### Scenario: Rótulo limitado
- **WHEN** a criação do rótulo `Média` falha com `HTTP 429: Too Many Requests`, e a repetição cria o rótulo
- **THEN** o lote espera 60 segundos, confere e cria o rótulo, cria a issue média, e segue

#### Scenario: Erro comum numa repetição
- **WHEN** a terceira esbarra no limite, e a repetição falha com `HTTP 422: Validation Failed`
- **THEN** o painel diz `parou em 3 de 8: gh: HTTP 422: Validation Failed`, e a terceira não é tentada de novo

#### Scenario: Erro de rede não é limite
- **WHEN** a terceira falha com `connection reset by peer`
- **THEN** o painel diz `parou em 3 de 8: gh: connection reset by peer`, sem esperar nem repetir

### Requirement: Aviso da espera pelo limite
Durante a espera de um limite, a lista SHALL mostrar `o GitHub limitou a criação: tento <k> de <n> de novo em 60 s (repetição <r> de 3)`, e o botão e o `i` continuam escondidos. `<k>` é a posição do problema no lote e `<n>` o tamanho do lote, os dois fixados no segundo toque; `<r>` é a repetição que vem.

#### Scenario: Texto da espera
- **WHEN** a terceira de um lote de 8 esbarra no limite pela primeira vez
- **THEN** a lista mostra `o GitHub limitou a criação: tento 3 de 8 de novo em 60 s (repetição 1 de 3)`

#### Scenario: i durante a espera
- **WHEN** o lote está esperando o limite do GitHub e a pessoa tecla `i`
- **THEN** não há botão nem `i`, e nenhum outro lote começa

### Requirement: Releitura antes de repetir
Quando a tentativa que esbarrou no limite foi um `gh issue create` sem resposta no prazo, o lote SHALL reler as issues com o rótulo `manual-tecnico` antes de repetir. Se o problema já tiver issue, o lote o liga a ela, a conta entre as criadas e segue, sem repetir. Se a releitura esbarrar no limite, conta como mais uma repetição limitada. Se falhar por outro motivo, o lote para com `parou em <k> de <n>: ` e o texto que o `a` usa nesse caso.

#### Scenario: A tentativa que esgotou o tempo criou a issue
- **WHEN** o `gh issue create` da terceira de 8 não responde no prazo, a busca do título não a acha, e a releitura traz a issue #50 com a marca do terceiro problema
- **THEN** o terceiro problema mostra `#50`, nenhuma outra issue é criada para ele, a quarta é pedida 2 segundos depois, e no fim o painel diz `8 issues criadas`

#### Scenario: Releitura falha antes de repetir
- **WHEN** o `gh issue create` da terceira não responde no prazo, e a releitura falha com `HTTP 502`
- **THEN** o painel diz `parou em 3 de 8: não consegui conferir as issues já criadas: r tenta de novo`, e a terceira não é tentada de novo

#### Scenario: Releitura limitada
- **WHEN** o `gh issue create` da terceira de 8 não responde no prazo, e a releitura falha com `HTTP 403: You have exceeded a secondary rate limit`
- **THEN** a lista mostra `o GitHub limitou a criação: tento 3 de 8 de novo em 60 s (repetição 2 de 3)`, e depois da espera o lote relê de novo antes de repetir

#### Scenario: Erro de limite explícito não relê
- **WHEN** a terceira falha com `HTTP 429: Too Many Requests`
- **THEN** a repetição acontece sem reler as issues com o rótulo

### Requirement: Parada pelo limite do GitHub
Se o mesmo problema esbarrar no limite na primeira tentativa e nas 3 repetições, o lote SHALL parar e dizer `parou em <k> de <n>: o GitHub limitou a criação; i de novo em alguns minutos continua de onde parou`. As issues já criadas continuam ligadas, e as que faltam MUST NOT ser tentadas.

#### Scenario: Limite que não passa
- **WHEN** num lote de 8 a terceira esbarra no limite em todas as 4 tentativas
- **THEN** o painel diz `parou em 3 de 8: o GitHub limitou a criação; i de novo em alguns minutos continua de onde parou`, duas issues ficam criadas e ligadas, e as outras cinco não são tentadas

#### Scenario: i depois da parada
- **WHEN** o lote parou pelo limite na terceira de 8, e a pessoa tecla `i` duas vezes minutos depois
- **THEN** o novo lote tem os 6 problemas sem issue, começando pelo terceiro

### Requirement: Lote interrompido pela recarga
Se o mod recarregar ou a sessão recomeçar com um lote em andamento, o lote para onde estava, sem aviso. A linha de progresso MUST sumir, e o botão e o `i` MUST voltar assim que as ligações forem conferidas, para que o `i` retome o lote.

#### Scenario: Recarga no meio do lote
- **WHEN** a lista mostra `criando 3 de 8…` e o mod recarrega
- **THEN** a linha de progresso some, e depois da leitura das ligações o botão volta com os problemas que ainda não têm issue
