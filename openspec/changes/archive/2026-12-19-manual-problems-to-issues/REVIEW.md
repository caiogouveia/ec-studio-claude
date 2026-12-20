---
change: manual-problems-to-issues
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-19

Três goldfish (intenção, lacunas e riscos, executabilidade). As perguntas repetidas entre as lentes foram juntadas, com a severidade mais alta.

- [x] **[bloqueante]** (spec "Botão", tasks 3.2) Que campos dizem que o manual foi lido e que o repositório foi lido, o que se vê enquanto o manual carrega ou falha, e o que é o `<n>`?
  - Elephant: o D2 define `manualProblemsAvailable(manual, issues, repoRoot)`. Ele usa `result.kind === 'ok'`, a `raiz` igual à do repositório, o total da `contagem`, e `issues.repo`/`failure` com as mesmas condições do botão `nova issue`. Enquanto o manual carrega, ou se a leitura falhou, o botão não aparece e não há aviso na sub-aba, porque o erro aparece na sub-aba Manual. O `<n>` é o total, sem filtro e com os já ligados. O código 2 é o `kind: 'none'` que já existe. Artefatos atualizados: `spec.md` ("Botão dos problemas do manual"), `design.md` (Context, D2), `tasks.md` (1.4, 3.2).
- [x] **[importante]** (spec, tasks) O que é o "botão do problema"? E `r`/`o` estão no mapa de teclas?
  - Elephant: era resto de redação e saiu do requisito do rascunho. A linha do problema é clicável e só põe o cursor nela; criar é com `a`. As teclas da vista ganharam requisito próprio ("Teclas da lista de problemas do manual"), e o D10 diz que só `m` é tecla nova no mapa: `a`, `o` e `f` já são da sub-aba, e `h`, `r`, `j` e `k` são comuns. Artefatos atualizados: `spec.md`, `design.md` (D8, D10), `tasks.md` (5.1).
- [x] **[importante]** (design D5, tasks 1.3) `problemDraft` tem um ou três argumentos? De onde vêm o título e o arquivo do módulo?
  - Elephant: tem um argumento, `problemDraft(row)`. O `problemsOf` já traz `titulo` e `arquivo` do módulo em cada linha (`ManualProblemRow`). Artefatos atualizados: `design.md` (D3, D5), `tasks.md` (1.1, 1.3).
- [x] **[importante]** (spec "Rascunho", tasks 4.1) Qual é o formato exato do corpo e o que acontece acima do limite com a marca?
  - Elephant: o D5 fixa o formato exato. O limite é 65536 menos `\n\n<marca>`; acima dele, o painel recusa sem armar, diz o limite e mantém o texto, como a regra de hoje. Artefatos atualizados: `design.md` (D5), `spec.md` (requisito novo "Limite do corpo com a marca", com cenário), `tasks.md` (1.3, 4.1).
- [x] **[importante]** (D6) O que acontece se o rótulo é criado e a issue falha, se o rótulo é apagado depois, se ele existe com outra caixa, ou se o `gh` está em outro idioma ("already exists")?
  - Elephant: o painel deixou de ler a mensagem de erro. Ele lista os rótulos (`gh label list --search`), compara sem distinguir maiúsculas e cria só se faltar. Se o create falha, lista de novo uma vez, o que cobre a corrida. O repositório só entra no "confirmado na sessão" depois de confirmado, e sai dele em qualquer falha da issue, para o rótulo apagado ser recriado. O rótulo criado antes de uma issue que falhou fica no repositório, o que é aceito. Artefatos atualizados: `design.md` (D6), `spec.md` (requisito "Rótulo manual-tecnico", cenários "Rótulo com outra caixa" e "Falha ao criar o rótulo"), `tasks.md` (4.3), `INTENT.md` (premissa).
- [x] **[importante]** (D6, spec "Publicar") A falha ambígua liga o problema? E se a releitura depois de criar falhar?
  - Elephant: a falha ambígua que acha a issue devolve o número, e o problema é ligado do mesmo jeito. Com o número 0, a ligação vem da releitura. Se a releitura falha, a ligação feita na hora fica: o átomo mantém o `byId` e grava o erro. O aviso `issue #<n> criada` sai, e o campo é esvaziado. Artefatos atualizados: `design.md` (D4, D6 passo 4), `spec.md` (cenário "Releitura falha depois de criar"), `tasks.md` (2.2, 4.3).
- [x] **[importante]** (D7) Há corrida entre a confirmação e a publicação? A armação vale para qual problema?
  - Elephant: a chave é `manual-dup:<id>`, então mover o cursor ou outra tecla desarma, e o `a` noutro problema só arma o dele. Antes de criar, a publicação relê as ligações (D6 passo 1): se outra pessoa criou a issue entre os toques, não cria e avisa `já tem #<n>`. Artefatos atualizados: `design.md` (D6, D7), `spec.md` (requisito "Confirmação de duplicada", cenários "Cursor muda entre os toques" e "Outra pessoa criou a issue antes"), `tasks.md` (4.1, 4.3).
- [x] **[importante]** (D4, spec "Sem ler as ligações") O que `a` faz com a leitura em andamento? O bloqueio de mais de 500 issues é eterno? Qual é o texto dos avisos, e há timeout?
  - Elephant: com a leitura em andamento, `a` diz `conferindo as issues já criadas…`. As três mensagens estão fixadas na spec. A leitura tem limite de 30 s. Com mais de 500 issues, o caminho é a nova issue comum, sem conferência; o caso é improvável e o aviso diz isso. Artefatos atualizados: `spec.md` ("Sem conferir as ligações, não cria", com cenário dos 500), `design.md` (D4), `tasks.md` (2.1, 4.4).
- [x] **[importante]** (D3) Qual é a normalização do texto? E dois problemas com o mesmo texto no mesmo módulo?
  - Elephant: a normalização é NFC, com `\s+` trocado por um espaço, sem pontas e com maiúsculas preservadas. Repetições no mesmo módulo ganham o sufixo de ordem a partir da segunda, e viram problemas distintos. Artefatos atualizados: `spec.md` ("Identidade", cenário "Mesmo texto duas vezes no módulo"), `design.md` (D3), `tasks.md` (1.2).
- [x] **[importante]** (D4) Com duas issues com a mesma marca, qual número aparece? E a raiz do manual diferente da raiz das issues?
  - Elephant: vale a aberta de menor número e, sem aberta, a fechada de maior número. O botão só aparece quando a `raiz` do manual é a raiz do repositório que a sub-aba mostra, o que impede ligar problemas de um manual a issues de outro repositório. Artefatos atualizados: `spec.md` ("Issues já ligadas" e "Botão"), `design.md` (D2, D4), `INTENT.md` (premissa).
- [x] **[importante]** (D5, segurança) Menções `@`, referências `#123`, HTML, `-->` e crases no texto ou na evidência; repositório público.
  - Elephant: o texto e a evidência vão em blocos `text` com cerca de crases dinâmica, então nada é interpretado. A marca é montada só a partir do id validado, que é hexadecimal e não pode conter `-->`. Sobre repositório público: o rótulo armado diz o repositório, a pessoa revisa o texto e os segredos já vêm omitidos. Avisar a visibilidade ficou como non-goal. Artefatos atualizados: `design.md` (D3, D5, Non-Goals, Risks), `spec.md` (cenário "Menção no texto do problema"), `tasks.md` (1.3).
- [x] **[importante]** (INTENT, cenários) Falta cenário de ponta a ponta da confirmação de duplicada.
  - Elephant: entrou o cenário "Criar outra issue para um problema ligado" (primeiro `a` arma, segundo abre), e a prova real da 5.4 inclui a confirmação. Artefatos atualizados: `spec.md`, `tasks.md` (5.4).
- [x] **[menor]** (spec, transições) O que acontece se o manual relido tira o problema do cursor ou deixa de estar disponível com a vista aberta? E o filtro sem resultado?
  - Elephant: o cursor vai para o primeiro problema. O manual indisponível mostra `o manual não está disponível`, e `h`/`m` voltam. O filtro sem resultado diz `nada com «…»`. Artefatos atualizados: `spec.md` ("Manual relido com a lista aberta", "Filtro e saída da lista de problemas"), `design.md` (D8), `tasks.md` (3.3, 3.4).
- [x] **[menor]** (tasks 3.1) "Sem regressão" não verifica a volta a `issues` nem os padrões; o nome do campo do cursor não está fixado.
  - Elephant: os campos são `issuesView` e `problemCursor`, o shape vai a `view-12`, e há cenário e teste de "Trocar de sub-aba". Artefatos atualizados: `design.md` (D1), `spec.md`, `tasks.md` (3.1).
- [x] **[menor]** (Migration, depends_on) O que acontece com o estado salvo no shape antigo? Falta `depends_on` para `ensureManual`, `openPage` e `filterOf`?
  - Elephant: subir o shape volta o `view` aos padrões, como nas changes anteriores (registrado em Context e Migration). As três funções já estão no código do `main`, vindas de changes arquivadas, e não há change ativa da qual esta dependa; o `depends_on` continua vazio.
- [x] **[menor]** (tasks 5.4) Como o `gh` de teste é autenticado e como evitar tocar no repositório real? E o mesmo texto em dois módulos na prova real?
  - Elephant: usa o `gh` logado da pessoa, num repositório novo e privado na conta dela, sempre com `-R` explícito, com confirmação antes de criar e de apagar. A prova copia um manual pequeno com o mesmo texto em dois módulos. Artefato atualizado: `tasks.md` (5.4).
- [x] **[menor]** (INTENT vs proposal) O `o` da página do módulo é escopo a mais?
  - Elephant: fica. É a forma de ler o problema por inteiro (o impacto e a correção sugerida só existem na página), ligada ao "ler os problemas" do pedido. Ficou registrado como premissa no INTENT.md.

## Rodada 2 · 2026-12-19

Um goldfish de verificação. Todas as respostas da rodada 1 estão nos artefatos; a correção do item bloqueante criou uma contradição, e apareceram lacunas menores.

- [x] **[importante]** (spec "Botão" vs D2) O botão aparece com `issues.failure === 'failed'`?
  - Elephant: aparece, como o `nova issue`: `failed` com o repositório conhecido é só a última releitura da lista que falhou. O cenário "Sem acesso" é o `gh` sem login, que não tem repositório. Artefatos atualizados: `spec.md` (condição reescrita), `tasks.md` (1.4).
- [x] **[importante]** (D2) Como se compara a raiz do manual com a do repositório?
  - Elephant: pelo caminho real dos dois (`$.fs.stat` com `resolve`), como o `openPage` já faz. Uma falha de resolução conta como diferente. Artefatos atualizados: `design.md` (D2), `spec.md`, `tasks.md` (3.2).
- [x] **[importante]** (D7 vs bloqueio) Qual vem primeiro no `a` de um problema ligado?
  - Elephant: primeiro o bloqueio da leitura (mesmo com ligações antigas na tela), depois a confirmação de duplicada, depois o `substituir rascunho?`. Artefatos atualizados: `design.md` (D7), `spec.md` ("Sem conferir as ligações, não cria"), `tasks.md` (4.4).
- [x] **[importante]** (D5) E um problema com mais de 256 caracteres no título?
  - Elephant: o título é cortado em 255 caracteres mais `…`, e o texto inteiro fica no bloco `Problema` do corpo. Artefatos atualizados: `design.md` (D5), `spec.md` (cenário "Problema longo"), `tasks.md` (1.3).
- [x] **[menor]** (D3) Corrigido o primeiro de dois textos iguais, o segundo herda a issue?
  - Elephant: herda. Fica aceito e registrado nos riscos, porque textos idênticos no mesmo módulo são raros. Artefato atualizado: `design.md` (Risks).
- [x] **[menor]** (D2) A lista fica velha, já que só o `r` relê?
  - Elephant: abrir a lista também relê o manual e as ligações. Artefatos atualizados: `design.md` (D2), `spec.md` ("Botão"), `tasks.md` (3.3).
