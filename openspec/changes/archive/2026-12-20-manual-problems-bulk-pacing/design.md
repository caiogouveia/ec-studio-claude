## Context

O motivo está em `proposal.md`, e o comportamento nos requisitos de `specs/github-issues/spec.md`. Hoje, `createVisible` (`hooks/issues/problems.tsx`) relê as ligações e cria as issues num laço `for` com `await`, tudo dentro do handler do `i` (ou do botão). Cada issue passa por `createProblemIssue` (`hooks/issues/draft.tsx`), que confere os rótulos com `ensureLabel` e cria a issue com `createIssue` (`hooks/issues/gh.ts`). O `createIssue` dá 60 s ao `gh issue create`. Uma resposta ambígua (tempo esgotado ou rede) faz uma busca pelo título nas issues da pessoa dos últimos 10 minutos.

O motor de plugins do Claude Code dá a cada hook 10 s de tempo próprio por despacho (`HookBudget.ms`). O relógio para enquanto uma chamada `$` está em andamento, como o `$.process.run` do `gh`, mas não para em `$.clock.sleep`: a espera conta no orçamento. Por isso o laço de hoje cabe no orçamento mesmo com 81 issues, e um laço com `sleep(2000)` entre as issues estouraria o orçamento depois de umas 5.

## Goals / Non-Goals

**Goals:**
- As esperas (2 s entre issues, 60 s antes de repetir) não contam no orçamento de nenhum hook.
- Uma repetição nunca cria uma segunda issue para o mesmo problema.
- Uma recarga no meio do lote não deixa o botão preso.

**Non-Goals:**
- Cancelar um lote em andamento.
- Ler o `Retry-After` do GitHub: o `gh` não o mostra na saída de `gh issue create`.
- Mudar o `a` de uma issue só, que continua com o `createIssue` de hoje e para no primeiro erro.

## Decisions

### D1. Um passo por temporizador
O lote vira uma sequência de passos, e cada passo cria (ou tenta) uma issue. O toque faz só a releitura inicial, monta a fila e agenda o primeiro passo com `$.clock.after(0, …)`. Ao terminar, cada passo agenda o próximo: com `BULK_GAP_MS = 2000` depois de uma issue criada, ou com `LIMIT_WAIT_MS = 60000` depois de um limite. Cada `fn` de `$.clock.after` roda no seu próprio despacho, com orçamento novo. Dentro do passo só há chamadas `$`, que não contam.

A fila e o estado (índice, tentativas, criadas, total, repositório, raiz) ficam numa variável do módulo, como o `isMaking` de hoje. O `isMaking` passa a valer do toque até o último passo, e não só até o fim do handler.

*Alternativas:* (a) `$.clock.sleep` dentro do laço: estoura o orçamento de 10 s. (b) `$.process.run(['sleep', '2'])`, para a espera virar uma chamada `$`: depende de um binário do sistema, gasta um processo por espera e não anda com o relógio de mentira dos testes. (c) `$.clock.every`: o intervalo fixo não combina com esperas de tamanhos diferentes.

### D2. Classificar o limite do GitHub
`gh.ts` ganha `isLimitText(text)`, verdadeiro quando o texto do erro casa `/timed? ?out|timeout|rate limit|submitted too quickly|HTTP 429/i`. O caso `secondary rate limit` está incluído em `rate limit`. O "prazo do painel" vira texto do mesmo jeito: quando o `$.process.run` esgota o `timeoutMs`, ele rejeita (`process timed out after 60000ms`), e o `run` de `hooks/git.ts` devolve `exitCode: -1` com essa mensagem no `stderr`. Um `gh` que não consegue nem começar (`spawn gh ENOENT`) não casa.

`createIssue` passa a devolver `{ kind: 'failed', error, isLimited, isTimedOut }`. `isTimedOut` é tempo esgotado sem a issue achada pela busca do título, e é o único caso que pede releitura (D3). `isLimited` é `isLimitText(error)`. Se a busca do título achar a issue, o resultado continua `created`, como hoje.

`createProblemIssue` repassa esses campos. Numa falha de `ensureLabel`, que devolve só o texto da primeira linha, ele calcula `isLimited = isLimitText(error)` e `isTimedOut = false`: um rótulo nunca relê, porque o `ensureLabel` já confere de novo se o rótulo existe antes de dar a falha. O `a` ignora os campos novos.

Uma repetição refaz o problema inteiro: confere de novo os rótulos que não estão no cache `labelled` (uma falha de rótulo não entra no cache, e uma falha de issue tira os dois rótulos dele) e cria a issue. O contador é por problema, e não por etapa.

*Alternativa:* tratar qualquer resposta ambígua como limite. Um `connection reset` ou um `could not resolve` repetiria por minutos uma rede caída, e a spec pede para esses pararem na hora. Um `i/o timeout` de rede, por sua vez, entra como limite. Aceito, porque a repetição com espera é inofensiva nesse caso.

### D3. Releitura antes de repetir
A releitura só acontece quando a tentativa limitada foi um `gh issue create` com `isTimedOut`. Um erro explícito de limite (403 ou 429) diz que a issue não foi criada, e reler gastaria mais uma chamada com o GitHub já limitando. A releitura usa `refreshManualIssues` e lê `readManualIssues`, como a releitura do segundo toque. Ela ainda é a única defesa por marca: a busca do título só olha os últimos 10 minutos e depende do índice de busca do GitHub.

- `links.byId[row.id]` existe: o problema já está ligado pela própria leitura. O passo conta a issue como criada, para o `<n> issues criadas` final, e segue para o próximo com `BULK_GAP_MS`.
- A releitura falhou e `isLimitText(links.error)`: a falha conta como mais uma repetição limitada, e o passo agenda a próxima espera.
- Falhou por outro motivo (`linksBlockOf` não vazio, incluindo mais de 500): o lote para com `parou em <k> de <n>: <texto>`.
- Senão, o passo repete o problema.

A primeira tentativa de cada problema não relê: a releitura do toque já valeu para o lote todo, como hoje.

### D4. Valores
`BULK_GAP_MS = 2000` dá no máximo 30 issues por minuto, abaixo das 80 que o GitHub documenta, e cumpre a recomendação de pelo menos 1 s entre escritas. `LIMIT_WAIT_MS = 60000` e `LIMIT_RETRIES = 3` vêm do limite secundário, que costuma passar em cerca de um minuto. No pior caso, um problema leva 4 tentativas × 60 s de tempo esgotado + 3 × 60 s de espera, perto de 7 minutos antes de o lote parar. Os três valores ficam como constantes exportadas de `problems.tsx`, e os testes os importam.

### D5. Textos na lista
`k` é a posição do problema na fila e `n` o tamanho da fila, os dois fixados depois da releitura do segundo toque. Um problema ligado pela releitura conta como criado. A linha de progresso (`setManualProgress`) mostra `criando <k> de <n>…` durante um passo. Nos 2 s até o seguinte, já mostra o `k` do próximo. Durante a espera do limite, mostra `o GitHub limitou a criação: tento <k> de <n> de novo em 60 s (repetição <r> de 3)`. O texto fica parado, sem contagem regressiva, para não redesenhar a lista a cada segundo.

Enquanto um `gh` está pendurado (até 60 s numa issue, 30 s num rótulo), a linha continua `criando <k> de <n>…`, porque o painel ainda não sabe se é limite. Aceito: é o mesmo que acontece hoje. Como `canMake` já exige `progress === ''`, o botão e o `i` continuam escondidos nas esperas sem código novo.

### D6. Recarga
Segundo a doc do motor, uma recarga roda o `register` e o `session.start` de novo. As variáveis do módulo zeram, e um laço feito de `$.clock.after` segue só "até a cópia antiga descarregar". Assim, a fila e o `isMaking` somem, e os temporizadores do lote antigo param. O `progress`, porém, fica em `$.state` e sobrevive, e é ele que hoje esconderia o botão para sempre. No `session.start`, o mod limpa `progress` com `setManualProgress($, '')`. Pela doc do motor, o `session.start` só roda numa carga nova do módulo (primeira carga, ativação, reinício do worker ou recarga), nunca no `/clear`. Por isso nenhum lote pode estar em andamento nesse ponto. A limpeza é incondicional. Se um `session.start` chegasse com um lote vivo no mesmo módulo, o pior seria a linha sumir até o próximo passo: um `i` não começa outro lote, porque o `createVisible` recusa enquanto existe um. Os testes rodam o hook num módulo próprio, fora do alcance de um `import`, e não conseguem simular a perda das variáveis do módulo.

Um `gh issue create` em voo na hora da recarga pode criar a issue sem que o lote a ligue. O próximo `i` relê as ligações pela marca no corpo, e a acha se o GitHub já a mostrar. É o mesmo risco residual do tempo esgotado (ver Riscos).

## Risks / Trade-offs

- [O limite do GitHub pode durar mais que as esperas] → No pior caso, com tempo esgotado em toda tentativa, um problema leva 4 × 60 s + 3 × 60 s, cerca de 7 minutos, antes de o lote parar. O lote para com a mensagem que manda tocar `i` em alguns minutos, e o `i` retoma de onde parou, porque a releitura tira os problemas que já têm issue. Não há teto para o lote inteiro: cada problema que passa zera o contador.
- [Um tempo esgotado em que o GitHub ainda vai criar a issue depois da releitura] → A releitura acontece depois de 60 s de tempo esgotado, então a issue costuma estar lá. Se não estiver, pode sair uma duplicada. O INTENT limita o critério de "não duplicar" ao que o GitHub já mostra. A busca do título continua como primeira defesa. A duplicada aparece na lista com dois `#`, e a pessoa fecha uma à mão. O risco existe hoje do mesmo jeito: hoje o `i` de novo também pode duplicar.
- [A recarga interrompe um lote de minutos] → Aceito, porque retomar sozinho está fora de escopo. D6 garante que o `i` volta.
- [O orçamento por despacho de `$.clock.after` não está documentado com todas as palavras] → A doc diz que cada `after` é um despacho e que o orçamento é por despacho. A tarefa de conferência roda um lote real de 8 ou mais issues num repositório de teste para confirmar.
- [Os testes do lote hoje esperam o `press` e conferem o resultado] → Com os passos em temporizadores, eles precisam avançar o relógio de mentira (`w.clock.advance`). Um helper `runBatch` avança até a linha de progresso sumir.
