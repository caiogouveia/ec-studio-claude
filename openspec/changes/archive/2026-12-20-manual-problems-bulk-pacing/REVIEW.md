---
change: manual-problems-bulk-pacing
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-20

Três goldfish (intenção, lacunas e riscos, executabilidade). 24 perguntas, 15 depois de juntar as duplicadas. Uma bloqueante.

- [x] **[bloqueante]** (design.md D3, spec "Releitura antes de repetir") Por que reler antes de toda repetição, se só o tempo esgotado justifica? E se a releitura também esbarrar no limite, o lote para cedo? (lacunas)
  - Elephant: a releitura passa a acontecer só depois de um `gh issue create` sem resposta no prazo. Um 403/429 explícito diz que a issue não foi criada. Uma releitura que esbarra no limite conta como mais uma repetição limitada, e só uma falha de outro tipo para o lote. Artefato atualizado: `spec.md` ("Releitura antes de repetir", com o cenário "Erro de limite explícito não relê"), `design.md` (D3), `proposal.md`, `tasks.md` (3.1).
- [x] **[importante]** (spec, design D2) O que é "tempo esgotado" de forma verificável? E o tempo esgotado de um rótulo conta como limite? (as três lentes)
  - Elephant: limite é o `gh` sem resposta no prazo do painel, ou um erro com `timeout`/`timed out`/`rate limit`/`submitted too quickly`/`HTTP 429`. O prazo esgotado chega como `process timed out after 60000ms`, porque o motor rejeita o `$.process.run` e o `run` do mod devolve essa mensagem. Vale para rótulo e issue. Artefato atualizado: `spec.md` ("Limite do GitHub no lote"), `design.md` (D2), `tasks.md` (1.1, com os casos verdadeiros e falsos).
- [x] **[importante]** (spec "Rótulo limitado", D1) Um limite no rótulo repete só o rótulo ou o problema todo? O contador é por problema ou por etapa? (as três lentes)
  - Elephant: refaz o problema inteiro (os rótulos fora do cache, depois a issue), e o contador é por problema. Artefato atualizado: `spec.md`, `design.md` (D2).
- [x] **[importante]** (spec "Parada pelo limite") Um erro comum (422, permissão) ou de rede numa repetição para na hora? Com que texto? (intenção, lacunas)
  - Elephant: para na hora, com `parou em <k> de <n>: gh: <erro>`. Um erro de rede que não fala em timeout não é limite. Artefato atualizado: `spec.md` (cenários "Erro comum numa repetição" e "Erro de rede não é limite"), `tasks.md` (3.1).
- [x] **[importante]** (INTENT, design Riscos) "Nenhuma repetição cria segunda issue" é absoluto, mas a mitigação é parcial (issue registrada tarde, busca de 10 minutos). (lacunas)
  - Elephant: o critério passou a ser não duplicar uma issue que o GitHub já mostra, na busca do título ou na releitura. A duplicada tardia é um risco residual que já existe hoje. Artefato atualizado: `INTENT.md` (critérios), `design.md` (Riscos).
- [x] **[importante]** (spec, D5) O que são `k` e `n`? Um problema ligado pela releitura conta em `<n> issues criadas`? A mensagem diz qual repetição? (as três lentes)
  - Elephant: `k` é a posição na fila e `n` o tamanho da fila, os dois fixados no segundo toque. Um problema ligado pela releitura conta como criado. O aviso ganha `(repetição <r> de 3)`. Artefato atualizado: `spec.md` (novo requisito "Aviso da espera pelo limite" e cenário da #50), `design.md` (D5), `proposal.md`.
- [x] **[importante]** (spec "Espera entre as issues") A espera vale depois de um problema ligado pela releitura? E antes do primeiro? De que instante se mede? (intenção, executabilidade)
  - Elephant: vale entre o fim de um problema (issue criada e ligada, ou ligada pela releitura) e o começo do seguinte. O primeiro não espera. Artefato atualizado: `spec.md` ("Criação do lote" e cenários), `tasks.md` (2.2).
- [x] **[importante]** (D5) Durante os 60 s de um `gh` pendurado a lista só mostra `criando…`. Isso basta? (intenção, lacunas)
  - Elephant: aceito e escrito, porque o painel ainda não sabe se é limite e hoje é igual. O pior caso por problema (cerca de 7 minutos) ficou nos riscos. Artefato atualizado: `design.md` (D5, Riscos).
- [x] **[importante]** (proposal, INTENT) O requisito "Lote interrompido pela recarga" é escopo extra? (intenção, executabilidade)
  - Elephant: é condição para o `i` retomar, que o INTENT já pressupõe. Com lotes de minutos, uma recarga no meio fica provável, e o `progress` preso em `$.state` esconderia o botão. Entrou como critério de sucesso. Artefato atualizado: `INTENT.md`.
- [x] **[importante]** (D6, tasks 4.1) Os temporizadores do módulo antigo morrem mesmo? E uma issue em voo na recarga? (lacunas, executabilidade)
  - Elephant: a doc do motor diz que a recarga roda `register` e `session.start` de novo e que um laço de `$.clock.after` só segue até a cópia antiga descarregar. O teste prova a parte do mod, e a 5.3 confere a parada ao vivo. A issue em voo é o mesmo risco residual do tempo esgotado. Artefato atualizado: `design.md` (D6), `tasks.md` (4.1, 5.3).
- [x] **[importante]** (tasks 2.1, 3.1) Os ganchos `w.create = { timeout }` e `manualListFails` existem? Como a busca do título não acha a issue? Como falhar só a terceira chamada? (executabilidade, lacunas)
  - Elephant: `w.create`, `manualListFails` e `w.answer` já existem. A tarefa 2.1 acrescenta `onIssueCreate(call)` e `onLabelCreate(name, call)` e diz como esvaziar a busca do título com `w.answer`. Artefato atualizado: `tasks.md` (2.1).
- [x] **[importante]** (tasks) A releitura final, o "fechar o painel não interrompe" e o `criando 2 de 2…` durante a espera não tinham teste atribuído. (executabilidade)
  - Elephant: entraram no teste da espera e num teste com o painel fechado. Artefato atualizado: `tasks.md` (2.2).
- [x] **[menor]** (tasks 5.3) A conferência ao vivo depende da pessoa, e o `REVIEW.md` não estava descrito. (as três lentes)
  - Elephant: a 5.3 pede o repositório e a permissão, diz o que conferir (mínimo de 8 issues novas) e, sem permissão, registra um item aberto neste arquivo com o caminho completo. Artefato atualizado: `tasks.md` (5.3).
- [x] **[menor]** (spec, Fora de escopo) Dois lotes ao mesmo tempo (duas sessões ou duas pessoas)? (lacunas)
  - Elephant: fora de escopo. A defesa continua sendo a releitura no começo do lote. Artefato atualizado: `INTENT.md` (Fora de escopo).
- [x] **[menor]** (spec "Espera entre as issues") O teste mede a partir do fim do `gh` ou do fim do passo? (executabilidade)
  - Elephant: do fim do problema, com a issue já ligada. No fake os dois coincidem, e a spec agora diz isso. Artefato atualizado: `spec.md`.

## Rodada 2 · 2026-12-20

Um goldfish de verificação, que conferiu as 15 respostas nos artefatos e achou 3 pontos novos.

- [x] **[importante]** (design.md D6) Um `session.start` sempre vem com o módulo recarregado? Num `/clear` sem recarga, limpar o `progress` liberaria um segundo lote em paralelo. (verificação)
  - Elephant: a doc do motor diz que o `session.start` roda uma vez por carga nova do módulo (primeira, ativação, reinício do worker, recarga), nunca no `/clear`. Por garantia, a limpeza só acontece com `isMaking` falso. Artefato atualizado: `design.md` (D6), `tasks.md` (4.1).
- [x] **[menor]** (spec "Releitura antes de repetir") A releitura que esbarra no limite não tinha cenário nem teste. (verificação)
  - Elephant: entrou o cenário "Releitura limitada" e o teste correspondente. Artefato atualizado: `spec.md`, `tasks.md` (3.1).
- [x] **[menor]** (INTENT.md `depends_on`) A change parte do texto de "Criação do lote" deixado pela `manual-problems-urgency-labels`, que não está em `depends_on`. (verificação)
  - Elephant: essa change já foi arquivada e sincronizada na spec principal, e `depends_on` só lista changes ativas. O que falta é commitar o arquivamento antes desta change, para o delta partir da spec que está no repositório. Fica como aviso para a pessoa, sem mudança de artefato.

## Divergências na implementação · 2026-12-20

- [x] **[menor]** (design.md D6, tasks 4.1) A guarda "limpar só com `isMaking` falso", da rodada 2, não pôde ser testada e se mostrou redundante.
  - Elephant: o hook roda num módulo próprio, que o `import` dos testes não alcança, então o teste não simula a perda das variáveis numa recarga. A guarda também não protege nada: com um lote vivo, o `createVisible` já recusa um segundo lote. A limpeza ficou incondicional, e o teste segura um lote e confere que um novo `session.start` limpa a linha e devolve o botão. Artefato atualizado: `design.md` (D6), `tasks.md` (4.1).

## Conferência ao vivo pendente · 2026-12-20

- [ ] **[importante]** (tasks 5.3) O orçamento de `$.clock.after` e a parada do lote na recarga não foram conferidos ao vivo. A pessoa preferiu deixar pendente.
  - Elephant: no próximo lote real, com o mod desta versão carregado, conferir três coisas: os `createdAt` das issues ficam a 2 s ou mais um do outro; nenhuma linha de hook pulado aparece no transcript; e, depois de uma recarga no meio do lote, a linha some e o `i` retoma.
