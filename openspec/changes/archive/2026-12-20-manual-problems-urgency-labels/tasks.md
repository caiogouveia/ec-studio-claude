## 1. Um teste para cada cenário

Todos os testes ficam em `mods/ec-studio/tests/spec.test.tsx` e rodam com `claude plugin test` dentro de `mods/ec-studio`. "Existe" é um teste da 0.6.3; "novo" é um teste que esta change escreve. Os 8 problemas do mundo de teste (`MODULES`) cobrem as quatro urgências, dois de cada, na ordem Crítica, Alta, Média, Baixa.

| Requisito · cenário | Teste | Afirmações exigidas |
|---|---|---|
| Publicar · Issue criada com o rótulo | existe: `Issue criada com o rótulo: the label made once, the mark at the end of the body, the problem shows the issue` | a issue sai com `['manual-tecnico', 'Crítica']` |
| Rótulo manual-tecnico · Rótulo inexistente | o mesmo | o primeiro `gh label create` é `manual-tecnico`, com `5319E7` e `Problema do manual técnico` |
| Rótulo manual-tecnico · Ordem dos rótulos | o mesmo | os `gh label create` saem na ordem `manual-tecnico`, `Crítica`, e antes do `gh issue create` |
| Rótulo manual-tecnico · Rótulo com outra caixa | novo: `Manual-Tecnico in another case is used, not made again` | com `w.labels = ['Manual-Tecnico']`, nenhum `gh label create manual-tecnico`; a issue é criada |
| Rótulo manual-tecnico · Falha ao criar o rótulo | existe: `Falha ao criar o rótulo: no issue, the error told, the draft kept` | sem mudança |
| Rótulo de urgência · Rótulo de urgência inexistente | novo: `the urgency label is made when missing, with its colour` | com `w.labels = ['manual-tecnico']`, um só `gh label create`: `Crítica`, `B60205`, `Urgência crítica (manual técnico)`; a issue sai com os dois rótulos |
| Rótulo de urgência · Rótulo de urgência com outra caixa | existe: `Rótulo com outra caixa: no new label` | com `['Manual-Tecnico', 'crítica']`, 0 `gh label create`; 1 issue |
| Rótulo de urgência · Acentos decompostos | novo: `an urgency label in NFD counts as the same` | com `['manual-tecnico', 'Crítica'.normalize('NFD')]`, 0 `gh label create`; 1 issue |
| Rótulo de urgência · Falha ao criar o rótulo de urgência | novo: `a failed urgency label makes no issue` | `w.labels = ['manual-tecnico']` e `w.labelFails = 'HTTP 403: Resource not accessible'`: 0 issues; o toast tem o erro; o campo mantém o texto |
| Rótulo de urgência · Segunda issue da mesma urgência | existe: o teste `Issue criada com o rótulo…` | depois da segunda issue crítica, o número de `gh label list` não muda e `gh label create` fica em 2 |
| Rótulo de urgência · Conferir de novo depois de uma falha | existe: `Outra pessoa criou a issue antes; a failed issue asks for the label again next time` | na nova tentativa, `gh label list` sobe 2, e as duas buscas são `manual-tecnico` e `Crítica`, nessa ordem |
| Rótulo de urgência · Falha no meio do lote | novo: `a failed urgency label stops the batch` | o `gh` falso ganha `w.labelFailsFor` (o nome que falha); com `'Média'`: 4 issues criadas, toast `parou em 5 de 8: gh: HTTP 403: Resource not accessible`, 4 `gh label create` (`manual-tecnico`, `Crítica`, `Alta`, `Média`), nenhuma issue média ou baixa |
| Criação do lote · Lote com filtro | existe: `i with a filter: the count armed, then one issue per visible problem with none, each linked` | `createdLabels` é `[['manual-tecnico', 'Crítica']]` |
| Criação do lote · Lote sem filtro | existe: `i without a filter: every problem with no issue, the label made once` | cada issue com `manual-tecnico` e a sua urgência; 5 `gh label create`, um por rótulo, com as cores da tabela |

Os outros cenários de "Publicar" e "Criação do lote" não mudam e continuam com os testes que já tinham.

- [x] 1.1 Acrescentar aos testes marcados "existe" as afirmações da tabela que ainda não estão lá: a descrição do `manual-tecnico`, a ordem dos `gh label create` antes do `gh issue create` e as duas buscas da reconferência. Pronto quando cada linha "existe" tiver todas as suas afirmações e `claude plugin test` der 0 falhas.
- [x] 1.2 Acrescentar ao mundo de teste `w.labelFailsFor?: string` (só o `gh label create` desse nome falha) e escrever os cinco testes "novo". Pronto quando passarem com `claude plugin test`.

## 2. Conferência

- [x] 2.1 Conferir no código:
  - em `mods/ec-studio/hooks/issues/manual-problems.ts`, que nomes, cores e descrições de `MANUAL_LABEL_DEF` e `URGENCY_LABELS` são os do delta;
  - em `hooks/issues/draft.tsx`, que `createProblemIssue` confere `manual-tecnico` antes da urgência, guarda os rótulos conferidos por repositório e nome (`labelled`) e, na falha da issue, apaga os dois;
  - em `hooks/issues/gh.ts`, que `ensureLabel` compara com `normalize('NFC')` e `toLowerCase()` e não usa `--force`.
- [x] 2.2 Conferir com `diff` que cada requisito MODIFIED do delta só difere do da spec principal (`openspec/specs/github-issues/spec.md`) nos trechos que a proposta lista.
- [x] 2.3 Se um teste novo falhar, ou se as conferências 2.1 e 2.2 acharem diferença entre o delta e o código, não mudar o código nesta change. Acrescentar ao `REVIEW.md` desta change (criado pela revisão) uma seção `## Divergências na implementação` com o cenário, o que o código faz e o que a spec diz, e avisar a pessoa, que decide se é defeito do código ou da spec.
- [x] 2.4 Rodar `openspec validate manual-problems-urgency-labels` na raiz do repositório (deve dizer `is valid`), e `claude plugin test` (0 falhas) e `claude plugin validate` (`Validation passed`) dentro de `mods/ec-studio`.
