## 1. Classificar o limite do GitHub (D2)

- [x] 1.1 Em `mods/ec-studio/hooks/issues/gh.ts`, acrescentar `isLimitText(text)` e os campos `isLimited` e `isTimedOut` na falha de `createIssue`. Testes de unidade em `tests/spec.test.tsx`:
  - dão verdadeiro: `HTTP 403: You have exceeded a secondary rate limit`, `was submitted too quickly`, `HTTP 429: Too Many Requests` e `Error: process timed out after 60000ms`;
  - dão falso: `HTTP 422: Validation Failed`, `HTTP 403: Resource not accessible`, `connection reset by peer` e `spawn gh ENOENT`;
  - `createIssue` com `w.create = { timeout: 'none' }` (gancho que já existe no mundo de teste) dá `isLimited: true, isTimedOut: true`;
  - com `{ timeout: 'made' }`, dá `created`, porque a busca do título acha a issue.

  Pronto quando `claude plugin test` passar dentro de `mods/ec-studio`.
- [x] 1.2 Em `hooks/issues/draft.tsx`, fazer `createProblemIssue` repassar `isLimited` e `isTimedOut`, calculando-os com `isLimitText(error)` e `false` numa falha de `ensureLabel`. O `a` não muda: os testes do `a` que já existem passam sem alteração.

## 2. Lote em passos com espera (D1, D4, D5)

- [x] 2.1 Preparar o mundo de teste de `tests/spec.test.tsx`.
  - Os ganchos `w.create` (`fails`, `timeout: 'made' | 'none'`), `w.manualListFails` e `w.answer` já existem.
  - Acrescentar `w.onIssueCreate?: (call: number) => World['create']`, chamado com a ordem (começando em 1) de cada `gh issue create`; o que ele devolve vale só para aquela chamada, no lugar de `w.create`.
  - Acrescentar `w.onLabelCreate?: (name: string, call: number) => string | undefined`: o texto devolvido faz aquele `gh label create` falhar com ele.
  - Para a busca do título não achar uma issue criada, o teste usa `w.answer` na linha `gh issue list … --author @me …`, devolvendo `['[]', 0]`.
  - Criar o helper `runBatch(ui, w)`, que avança `w.clock` em passos de 1 s até a linha de progresso sumir, com no máximo 1000 voltas, e falha se não sumir.
  - Ajustar para usarem `runBatch` os testes do lote que já existem: `i with a filter…`, `i without a filter…`, `i stops at the first failure…`, `i shows its progress`, `i stops when the label cannot be made`, `i stops at a body past the limit`, `a failed urgency label stops the batch` e `i: the read before making fails…`.
  - O teste `i stops at the first failure…` passa a usar `HTTP 422: Validation Failed` (cenário "Falha na terceira").

  Pronto quando esses testes compilarem. Antes da 2.2, os que dependem de espera podem falhar.
- [x] 2.2 Em `hooks/issues/problems.tsx`, reescrever `createVisible`.
  - O toque faz a releitura e agenda o primeiro passo com `$.clock.after(0, …)`.
  - Cada passo cria um problema e agenda o seguinte com `BULK_GAP_MS`.
  - `isMaking` vale até o último passo, e no fim o lote relê as issues e as ligações, como hoje.
  - Exportar `BULK_GAP_MS`, `LIMIT_WAIT_MS` e `LIMIT_RETRIES`.

  Pronto quando os testes de 2.1 passarem, junto com um teste novo, `Espera entre as issues: the second issue waits 2 s`. Num lote de 2, depois da primeira issue criada e ligada, ele prova que:
  - a lista mostra `criando 2 de 2…`;
  - nenhum `gh issue create` roda depois de avançar `BULK_GAP_MS - 1` ms;
  - o segundo `gh issue create` roda ao completar `BULK_GAP_MS`;
  - no fim, há um `gh issue list` (lista e ligações) depois do último `issue create`.

  Um teste `the batch goes on with the pane closed` fecha o painel depois do primeiro passo, avança o relógio e confere que as issues seguintes saem.

## 3. Repetir no limite (D2, D3, D5)

- [x] 3.1 Implementar a repetição em `problems.tsx`. Num limite, o passo mostra o aviso de espera e agenda a repetição com `LIMIT_WAIT_MS`. Só depois de um `isTimedOut`, relê as ligações (D3). Depois de `LIMIT_RETRIES` repetições limitadas, o lote para com o texto da spec. Testes novos, um por cenário, num lote de 8:
  - `Limite e depois sucesso`: `onIssueCreate` devolve `{ fails: 'HTTP 403: You have exceeded a secondary rate limit' }` na chamada 3. Depois de `LIMIT_WAIT_MS - 1` ms ainda há 3 `issue create`, e no fim há 8 issues e o toast `8 issues criadas`.
  - `Texto da espera`: no mesmo arranjo, durante a espera, a lista mostra `o GitHub limitou a criação: tento 3 de 8 de novo em 60 s (repetição 1 de 3)`.
  - `Tempo esgotado sem a issue`: `{ timeout: 'none' }` na chamada 3. A terceira é pedida de novo depois da espera, e no fim há 8 issues.
  - `Rótulo limitado`: `onLabelCreate` devolve `HTTP 429: Too Many Requests` na primeira vez de `Média`. Depois da espera, o rótulo `Média` é criado, e no fim há 8 issues.
  - `Erro comum numa repetição`: na chamada 3, limite; na 4, `{ fails: 'HTTP 422: Validation Failed' }`. O toast é `parou em 3 de 8: gh: HTTP 422: Validation Failed`, e há 2 issues.
  - `Erro de rede não é limite`: `{ fails: 'connection reset by peer' }` na chamada 3. O toast é `parou em 3 de 8: gh: connection reset by peer`, sem nenhum `issue create` depois.
  - `i durante a espera`: durante a espera não há `key-bulk` nem `iproblems-bulk`, e um `i` não arma outro lote.
  - `A tentativa que esgotou o tempo criou a issue`: `{ timeout: 'made' }` na chamada 3, com a busca do título vazia por `w.answer`. A releitura liga a issue, a quarta é pedida 2 s depois, só há 8 issues em `w.created`, e o toast diz `8 issues criadas`.
  - `Releitura falha antes de repetir`: `{ timeout: 'none' }` na chamada 3 e `manualListFails = 'HTTP 502'` antes da releitura. O toast é `parou em 3 de 8: não consegui conferir as issues já criadas: r tenta de novo`, e não há quarta chamada.
  - `Releitura limitada`: `{ timeout: 'none' }` na chamada 3, e a releitura falha uma vez com `HTTP 403: You have exceeded a secondary rate limit`. A lista mostra `… (repetição 2 de 3)`, e depois da espera há outra releitura antes da chamada 4.
  - `Erro de limite explícito não relê`: com `HTTP 429` na chamada 3, nenhum `gh issue list --label manual-tecnico` roda entre a chamada 3 e a 4.
  - `Limite que não passa`: limite nas chamadas 3 a 6. O toast é `parou em 3 de 8: o GitHub limitou a criação; i de novo em alguns minutos continua de onde parou`, com 2 issues e 6 `issue create` no total.
  - `i depois da parada`: depois do caso anterior, sem limite, `i` duas vezes arma `criar 6 issues em acme/app? i de novo`, e o primeiro título criado é o do terceiro problema.

  Pronto quando todos passarem com `claude plugin test`.

## 4. Recarga (D6)

- [x] 4.1 No `session.start` de `hooks/register.tsx`, limpar a linha de progresso do lote. Teste novo, `Recarga no meio do lote: the progress cleared, the button back`: com a linha de um lote em `$.state` (o `$` dos testes não escreve em `$.state`: o teste segura um lote em `criando 1 de 2…`), dispara um novo `session.start`. Depois, a linha some, e depois da leitura das ligações `iproblems-bulk` aparece. O teste prova só o que é do mod. Que os temporizadores do módulo antigo param na recarga é garantia do motor (D6), e a 5.3 confere ao vivo. Pronto quando passar com `claude plugin test`.

## 5. Documentação e conferência

- [x] 5.1 Em `mods/ec-studio/README.md`, no parágrafo do lote, dizer duas coisas: as issues saem com 2 s entre elas; quando o GitHub limita, o lote espera 1 minuto e tenta de novo até 3 vezes antes de parar, e o `i` retoma de onde parou. Pronto quando o parágrafo disser isso e "o primeiro erro do `gh` para o resto" ganhar a exceção do limite.
- [x] 5.2 Rodar `openspec validate manual-problems-bulk-pacing` na raiz (deve dizer `is valid`), e `claude plugin test` (0 falhas) e `claude plugin validate .` (`Validation passed`, com os mesmos avisos de antes) dentro de `mods/ec-studio`.
- [x] 5.3 Pedir à pessoa um repositório de teste e a permissão para criar issues nele. Com a permissão, rodar um lote real de pelo menos 8 problemas sem issue e conferir três coisas:
  - os `createdAt` das issues novas ficam a 2 s ou mais um do outro;
  - nenhuma linha de hook pulado (orçamento) aparece no transcript;
  - uma recarga do mod no meio do lote para as criações, e o `i` retoma.

  Sem a permissão, acrescentar ao `REVIEW.md` desta change (`openspec/changes/manual-problems-bulk-pacing/REVIEW.md`) um item aberto `- [ ]` dizendo que o orçamento de `$.clock.after` e a parada na recarga não foram conferidos ao vivo, e avisar a pessoa.
