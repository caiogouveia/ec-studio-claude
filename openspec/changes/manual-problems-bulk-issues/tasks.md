## 1. Um teste para cada cenário

Todos os testes ficam em `mods/ec-studio/tests/spec.test.tsx`, na seção "i: the issues of the visible problems with none, twice", e rodam com `claude plugin test` dentro de `mods/ec-studio`. A tabela diz, para cada cenário novo do delta, o teste e o que ele precisa afirmar. "Existe" é um teste da 0.6.2; "novo" é um teste que esta change escreve.

| Cenário | Teste | Afirmações exigidas |
|---|---|---|
| i na ajuda | novo: `i in the help of the problems list` | a ajuda (`0`) da lista mostra `cria as issues dos problemas visíveis sem issue (dois toques)` |
| Sem filtro | existe: `i with a filter: the count armed, then one issue per visible problem with none, each linked` | com 1 dos 8 ligado, o botão diz `criar as issues dos 7 problemas sem issue` |
| Com filtro de um só | o mesmo | com `Crítica`, o botão diz `criar a issue do problema sem issue do filtro` |
| Primeiro toque | o mesmo | o primeiro `i` arma `criar 1 issue em acme/app? i de novo`; 0 `gh issue create` |
| Lote com filtro | o mesmo | 1 issue; título igual ao texto do crítico; corpo termina com a marca; rótulo `manual-tecnico`; o problema mostra `#13`; toast `1 issue criada` |
| Todos com issue | o mesmo | depois do lote, nem o botão nem `key-bulk` existem |
| Lote sem filtro | existe: `i without a filter: every problem with no issue, the label made once` | 8 títulos na ordem da lista; 1 `gh label create`; toast `8 issues criadas` |
| Outra tecla no meio | existe: `i: another key between the two presses disarms; with the links unread it makes nothing` | `i`, `j`, `i` cria 0 e deixa o botão com `? i de novo` |
| Leitura falhou | o mesmo | depois de `HTTP 502` no `r`, nem botão nem `key-bulk`; 0 `gh issue create` |
| Leitura em andamento | novo: `i hidden while the links are read` | com a leitura segurada (`manualGate`), nem botão nem `key-bulk`; solta, o botão aparece |
| Mais de 500 com o rótulo | novo: `i hidden past 500 labelled issues` | com 501 issues com o rótulo, nem botão nem `key-bulk` |
| i durante um lote | novo: `i during a batch starts no other` | com o primeiro `gh issue create` segurado (`createGate`), um `i` não cria nada a mais; no fim, exatamente 2 issues |
| Segundo toque tarde demais | novo: `i: a second press after 5 s only arms again` | `i`, `w.clock.advance(6000)`, `i`: 0 criadas, o botão com `? i de novo` |
| Contagem mudou entre os toques | novo: `i: a new count arms again instead of making` | `i` com 7, filtro `Crítica`, `i`: 0 criadas, o botão com `criar 1 issue em acme/app? i de novo` |
| Ligado por outra pessoa entre os toques | novo: `i: a problem linked between the presses is left out` | 2 sem issue; `i`; o `gh` falso passa a listar (`w.manualIssues`) uma issue com a marca de um; `i`: 1 issue, a do outro |
| Releitura falha no segundo toque | novo: `i: the read before making fails, nothing is made` | `i`; `w.manualListFails = 'HTTP 502'`; `i`: 0 criadas; toast `não consegui conferir as issues já criadas: r tenta de novo` |
| Progresso | novo: `i shows its progress` | com o primeiro `gh issue create` segurado, a lista mostra `criando 1 de 2…`; solto, a linha some |
| Falha na terceira | existe: `i stops at the first failure and keeps what it made` | toast `parou em 3 de 8: gh: HTTP 403: rate limit`; 2 criadas; `#13` e `#14` na lista; 3 chamadas ao `gh issue create`, nenhuma a mais |
| Falha ao criar o rótulo | novo: `i stops when the label cannot be made` | `w.labelFails = 'HTTP 403: Resource not accessible'`: 0 criadas; toast `parou em 1 de 8: gh: HTTP 403: Resource not accessible` |
| Corpo acima do limite | novo: `i stops at a body past the limit` | um painel com 2 problemas, o segundo com texto de 70 000 caracteres: 1 criada; toast `parou em 2 de 2: o corpo passa de <limite> caracteres`, com o limite `65536 - MARK_ROOM` |

O cenário "Rodapé da lista" não muda e já é coberto pelo teste `m na ajuda; the list legend has a, o, f and m; a plain new issue carries no label`.

- [x] 1.1 Conferir os quatro testes marcados "existe" contra a coluna de afirmações e acrescentar as que faltarem: a contagem exata de `gh issue create` em "Falha na terceira" e o toast `1 issue criada` em "Lote com filtro". Pronto quando cada linha "existe" da tabela tiver todas as suas afirmações e `claude plugin test` der 0 falhas.
- [x] 1.2 Escrever os testes "novo" de bloqueio e confirmação: `i in the help of the problems list`, `i hidden while the links are read`, `i hidden past 500 labelled issues`, `i during a batch starts no other`, `i: a second press after 5 s only arms again` e `i: a new count arms again instead of making`. Pronto quando passarem com `claude plugin test`.
- [x] 1.3 Escrever os testes "novo" da criação e das paradas: `i: a problem linked between the presses is left out`, `i: the read before making fails, nothing is made`, `i shows its progress`, `i stops when the label cannot be made` e `i stops at a body past the limit`. O último monta o painel com `manualPanelOf([manualModule(...)])`. Pronto quando passarem com `claude plugin test`.

## 2. Conferência

- [x] 2.1 Conferir no código cada texto exato do delta (`criar as issues dos`, `criar a issue do problema sem issue`, ` do filtro`, `? i de novo`, `conferindo as issues já criadas…`, `criando <k> de <n>…`, `issues criadas`, `parou em <k> de <n>: gh:`, `o corpo passa de`) com `grep` em `mods/ec-studio/hooks/issues/problems.tsx` e `hooks/issues/draft.tsx`, e conferir que `CONFIRM_MS` é 5000 em `hooks/confirm.ts`.
- [x] 2.2 Se um teste ou a conferência da 2.1 mostrar diferença entre o delta e o código, não mudar o código nesta change. Acrescentar ao `REVIEW.md` desta change uma seção `## Divergências na implementação` com o cenário, o que o código faz e o que a spec diz, e avisar a pessoa antes de seguir. Sem diferença, nada a registrar.
- [x] 2.3 Rodar `openspec validate manual-problems-bulk-issues` na raiz do repositório, e `claude plugin test` e `claude plugin validate` dentro de `mods/ec-studio`, sem erro.
