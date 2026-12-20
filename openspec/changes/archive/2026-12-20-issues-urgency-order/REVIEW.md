---
change: issues-urgency-order
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-20

- [x] **[importante]** (design.md D1, spec) Cortar pelas 1000 mais recentes antes de ordenar não esconde de novo as Críticas antigas, acima de 1000 issues?
  - Elephant: sim, e é decisão consciente: acima de 1000, uma Crítica antiga pode ficar fora, e o aviso leva ao navegador. Ler por rótulo à parte multiplica as consultas para um caso que o repositório real (170) não tem. Escrito na spec (requisito e cenário "Mais de 1000 issues") e no D1.
- [x] **[importante]** (design.md D1) O `gh issue list` devolve pela data de atualização, como a spec dizia?
  - Elephant: não. Conferido: ele devolve pela criação, e o corte de hoje já era pela criação. `--search "sort:updated-desc"` resolveria a ordem, mas a busca do GitHub para em 1000 resultados e não daria para saber se há mais. A spec passa a dizer "criadas mais recentemente". Artefatos: spec, D1.
- [x] **[importante]** (D1, tasks 1.2) O que acontece se a consulta passar dos 60 s ou falhar no meio da paginação?
  - Elephant: é uma falha da consulta como as de hoje: estado `failed`, lista anterior à mostra com o erro (requisito "Estados sem acesso ao GitHub"). Os 60 s são estimativa, dita como tal. Artefatos: spec, D1.
- [x] **[importante]** (spec, tasks 3.1) Faltam os limites exatos: 1000 sem aviso, 1001 com aviso, e que a consulta pede `--limit 1001`.
  - Elephant: cenário "Exatamente 1000 issues" novo; a tarefa 1.2 pede `--limit 1001` e testes unitários de 1000/1001; o teste de "Mais de 1000" confere o argumento. Artefatos: spec, tasks.
- [x] **[importante]** (tasks 1.1, 1.2, 3.1) Como testar `urgencyOf`, a ordenação e os cenários sem um repositório real?
  - Elephant: testes unitários das duas funções puras (casos listados nas tarefas) e testes do mod com o simulador de processos que os testes da sub-aba Issues já usam, gerando a saída do `gh` com N issues. Artefato: tasks.
- [x] **[importante]** (spec, D3) "Nenhuma issue com urgência, sem títulos" vale para a lista toda ou para o que está à mostra depois do filtro? E um grupo zerado pelo filtro?
  - Elephant: para o que está à mostra, como no D3; grupo sem issue à mostra não tem título. Cenário novo "Filtro só com issues sem urgência". Artefatos: spec, D3.
- [x] **[importante]** (spec, proposal) O cursor quando a issue muda de grupo ou some, e o Workbench, que o INTENT cita?
  - Elephant: o cursor é a chave `issue:<n>` e acompanha a issue; se ela some, vale o que vale hoje. Nenhuma ação do painel muda rótulos. O Workbench usa a mesma função de desenho; cenário "Workbench na sub-aba Issues" novo e item na conferência ao vivo. O "Detalhe da change" saiu da proposta: ele busca issues pelo número, não lista em ordem. Artefatos: spec, D2, D3, tasks, proposal.
- [x] **[importante]** (D1) Quais campos a consulta traz, e o tamanho com 1000?
  - Elephant: os de hoje, sem `body`: cerca de 450 bytes por issue, 450 KB para 1000. Artefato: D1.
- [x] **[menor]** (D2) `urgencyOf` num módulo chamado manual-problems, e `URGENCIES` tem os acentos?
  - Elephant: tem (`['Crítica', 'Alta', 'Média', 'Baixa']`), e fica lá para que rótulo criado e lido sejam o mesmo; mover é limpeza à parte. Artefato: D2.
- [x] **[menor]** (spec) Rótulos sem acento (`Critica`) contam?
  - Elephant: não; o mod cria com acento, e aceitar variantes seria adivinhar. Escrito no requisito e no D2, com teste unitário.
- [x] **[menor]** (D2) Desempate com a mesma data?
  - Elephant: número decrescente. Artefatos: spec, D2, tasks.
- [x] **[menor]** (tasks 2.1) Cor do título `sem urgência`?
  - Elephant: `TONE.dim`. Artefato: D3.
- [x] **[menor]** (tasks 3.2) Em que pasta roda cada verificação?
  - Elephant: `claude plugin test/validate` em `mods/ec-studio`, `check-docs` na raiz. Artefato: tasks.
- [x] **[menor]** (tasks 4.2) A conferência ao vivo depende de 170 issues e de o desenho de 1000 linhas não pesar.
  - Elephant: a tarefa diz que vale o número atual do `gh`, e pede rolar sem travar. Um tempo de desenho medido fica fora: o repositório real não tem 1000 issues.
- [x] **[menor]** (spec) Um rótulo `Alta` com outro sentido num repositório qualquer?
  - Elephant: conta como urgência; risco registrado no design, sem como distinguir.

## Divergências na implementação · 2026-12-20

- [x] **[importante]** (D2, Migration Plan) Na conferência ao vivo, depois do `/reload-plugins`, a lista apareceu com `Média · 27` no topo e fora da ordem: o reload mantém o `$.state`, e a lista guardada era a da versão anterior (100 issues, pela data), sobre a qual o desenho novo pôs os títulos.
  - Elephant: a ordem passa a ser aplicada também no desenho (`inUrgencyOrder`, em `gh.ts`, usada pelo `parseIssueList` e pelo painel), e o átomo das issues muda de forma (`issues-1` → `issues-2`), para uma lista guardada por versão anterior ser descartada e lida de novo. Teste novo: lista guardada fora de ordem, com o `gh` sem rede, desenhada na ordem da urgência. O "Migration Plan" do design dizia que o átomo não mudava de forma: atualizado.

## Conferência ao vivo · 2026-12-20

- [x] **[importante]** (tarefa de conferência ao vivo) Conferido pelo usuário no Claude Code.
  - Elephant: tudo funcionou como a spec descreve.
