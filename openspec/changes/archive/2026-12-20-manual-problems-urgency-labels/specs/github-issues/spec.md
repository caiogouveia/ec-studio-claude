## MODIFIED Requirements

### Requirement: Publicar a issue de um problema
O `a` seguinte ao Enter SHALL criar a issue no repositório da sub-aba Issues, uma vez só, com o título e o corpo do campo, os rótulos `manual-tecnico` e o da urgência do problema (requisito "Rótulo de urgência") e, no fim do corpo, uma marca oculta (comentário HTML) com a identidade do problema. A marca MUST ser acrescentada na publicação e não aparece no campo. Antes de criar, o painel MUST conferir de novo as issues ligadas: se o problema já tiver issue, não cria, e avisa `já tem #<n>`. Depois de criar, o campo é esvaziado, o painel avisa `issue #<n> criada`, e o problema passa a mostrar `#<n>`. A falha ambígua segue a regra de hoje: se a issue foi criada, o problema é ligado a ela do mesmo jeito.

#### Scenario: Issue criada com o rótulo
- **WHEN** a pessoa confirma com `a` a issue do crítico do módulo 03
- **THEN** o GitHub recebe uma issue com os rótulos `manual-tecnico` e `Crítica` e a marca do problema no corpo, o painel avisa `issue #41 criada`, e o problema mostra `#41`

#### Scenario: Outra pessoa criou a issue antes
- **WHEN** entre abrir o campo e confirmar, a issue #43 com a marca do problema é criada por outra pessoa
- **THEN** nenhuma issue é criada, o painel avisa `já tem #43`, e o texto continua no campo

#### Scenario: Releitura falha depois de criar
- **WHEN** a issue #41 é criada e a releitura das issues ligadas falha
- **THEN** o painel avisa `issue #41 criada`, o problema mostra `#41`, e a lista mostra o aviso da falha da leitura

### Requirement: Rótulo manual-tecnico
Antes de criar a issue de um problema, o painel SHALL conferir se o repositório tem o rótulo `manual-tecnico`, sem distinguir maiúsculas. Se não tiver, cria o rótulo, com a cor `5319E7` e a descrição `Problema do manual técnico`, sem mudar nenhum rótulo existente. O `manual-tecnico` é conferido antes do rótulo da urgência. Se a criação do rótulo falhar e ele continuar ausente, nenhuma issue é criada, o painel mostra a primeira linha do erro e o texto continua no campo. Na mesma sessão, um rótulo já conferido num repositório não é conferido de novo. Se uma criação de issue falhar, a próxima confere de novo os rótulos daquela issue: `manual-tecnico` e o da urgência.

#### Scenario: Rótulo inexistente
- **WHEN** o repositório não tem o rótulo `manual-tecnico` e a pessoa publica a issue de um problema
- **THEN** o rótulo é criado, e a issue é criada com ele

#### Scenario: Ordem dos rótulos
- **WHEN** o repositório não tem nenhum dos dois rótulos e a pessoa publica a issue de um crítico
- **THEN** o painel cria primeiro `manual-tecnico`, depois `Crítica`, e então a issue

#### Scenario: Rótulo com outra caixa
- **WHEN** o repositório tem o rótulo `Manual-Tecnico`
- **THEN** o `manual-tecnico` não é criado, o `Manual-Tecnico` não é alterado, e a issue é criada

#### Scenario: Falha ao criar o rótulo
- **WHEN** a criação do rótulo falha com `HTTP 403: Resource not accessible`
- **THEN** nenhuma issue é criada, o painel mostra `HTTP 403: Resource not accessible`, e o texto continua no campo

### Requirement: Criação do lote
No segundo toque, o painel SHALL reler as issues com o rótulo `manual-tecnico` antes de criar, mostrando `conferindo as issues já criadas…`. Se a releitura não puder conferir as ligações, nada é criado, e o painel avisa com o mesmo texto que o `a` usa nesse caso (`não consegui conferir as issues já criadas: r tenta de novo`, ou o dos 500). O lote é o que estiver visível e sem issue depois da releitura. As issues MUST sair uma por uma, na ordem da lista, com o título, o corpo, os rótulos e a marca do rascunho que `a` monta, sem abrir o campo. Cada rótulo (`manual-tecnico` e o de cada urgência do lote) é criado uma vez, se faltar, como no `a`. Cada issue criada é ligada ao seu problema na hora. No fim, o painel diz `<n> issues criadas` (ou `1 issue criada`) e relê a lista de issues e as ligações. Fechar ou recolher o painel não interrompe o lote.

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

## ADDED Requirements

### Requirement: Rótulo de urgência
A issue de um problema do manual SHALL levar, além de `manual-tecnico`, o rótulo da urgência do problema, com o nome que o manual usa. A urgência é sempre uma das quatro abaixo, porque a lista só lê essas quatro do manual. Antes de criar a issue, o painel confere esse rótulo como confere o `manual-tecnico`, um rótulo de cada vez, na hora de cada issue: sem distinguir maiúsculas nem a forma Unicode dos acentos (NFC e NFD contam como o mesmo nome), criando-o só se faltar. Um rótulo existente MUST NOT ser alterado, mesmo com outra cor ou descrição. Rótulos criados pelo painel:

| Rótulo | Cor | Descrição |
|---|---|---|
| `Crítica` | `B60205` | `Urgência crítica (manual técnico)` |
| `Alta` | `D93F0B` | `Urgência alta (manual técnico)` |
| `Média` | `FBCA04` | `Urgência média (manual técnico)` |
| `Baixa` | `C5DEF5` | `Urgência baixa (manual técnico)` |

Se a criação do rótulo da urgência falhar e ele continuar ausente, a issue não é criada, e vale o mesmo aviso da falha do `manual-tecnico`; num lote, vale a parada no primeiro erro, e as issues já criadas continuam ligadas. A conferência só uma vez por sessão e a reconferência depois de uma falha seguem o requisito "Rótulo manual-tecnico".

#### Scenario: Rótulo de urgência inexistente
- **WHEN** o repositório tem `manual-tecnico` mas não `Crítica`, e a pessoa publica a issue de um crítico
- **THEN** só o rótulo `Crítica` é criado, com a cor `B60205` e a descrição `Urgência crítica (manual técnico)`, e a issue sai com `manual-tecnico` e `Crítica`

#### Scenario: Rótulo de urgência com outra caixa
- **WHEN** o repositório tem `Manual-Tecnico` e `crítica`
- **THEN** nenhum rótulo é criado nem alterado, e a issue do crítico é criada

#### Scenario: Rótulo de urgência com os acentos decompostos
- **WHEN** o repositório tem `manual-tecnico` e `Crítica` escrito com o acento decomposto (NFD)
- **THEN** nenhum rótulo é criado, e a issue do crítico é criada

#### Scenario: Falha ao criar o rótulo de urgência
- **WHEN** o repositório tem `manual-tecnico`, não tem `Crítica`, e a criação de `Crítica` falha com `HTTP 403: Resource not accessible`
- **THEN** nenhuma issue é criada, o painel mostra `HTTP 403: Resource not accessible`, e o texto continua no campo

#### Scenario: Segunda issue da mesma urgência
- **WHEN** a sessão já publicou a issue de um crítico e a pessoa publica a de outro crítico
- **THEN** nenhum rótulo é listado nem criado de novo

#### Scenario: Conferir de novo depois de uma falha
- **WHEN** a criação de uma issue de crítico falha, e a pessoa tenta de novo
- **THEN** o painel confere de novo `manual-tecnico` e `Crítica` antes de criar

#### Scenario: Rótulo de urgência falha no meio do lote
- **WHEN** num lote de 8 (2 de cada urgência, na ordem Crítica, Alta, Média, Baixa) a criação do rótulo `Média` falha com `HTTP 403: Resource not accessible`
- **THEN** o painel diz `parou em 5 de 8: gh: HTTP 403: Resource not accessible`, as 4 issues críticas e altas continuam criadas e ligadas, e as 4 restantes não são tentadas
