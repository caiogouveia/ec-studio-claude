## 1. Funções puras dos problemas

- [x] 1.1 Em `mods/ec-studio/hooks/issues/manual-problems.ts` (novo), criar `problemsOf(panel): ManualProblemRow[]` com `{id, modulo, titulo, arquivo, urgencia, txt, evid}`, na ordem do D8. Verificar com teste em `tests/spec.test.tsx` que um painel com críticos no 03 e altos no 05 e no 01 sai na ordem 03, 01, 05.
- [x] 1.2 Criar `problemId(modulo, txt, ordem)` (D3), com FNV-1a 64 em `BigInt` sobre UTF-8 do texto normalizado e o sufixo de ordem a partir da segunda repetição. Criar também `markOf(id)` e `idsInBody(body)`. Verificar com teste:
  - o mesmo texto em 02 e 08 dá ids diferentes;
  - mudar só a evidência ou os espaços internos não muda o id;
  - o mesmo texto duas vezes no 05 dá dois ids;
  - um corpo sem marca, ou com marca de formato errado, não dá id.
- [x] 1.3 Criar `problemDraft(row)` no formato exato do D5, com cerca de crases dinâmica. Verificar com teste:
  - o rascunho do crítico do 03 é igual ao texto esperado;
  - um problema com `@admin`, `#12` e crases fica dentro do bloco `text`;
  - um texto com quebra de linha vira título de uma linha;
  - um texto de 300 caracteres vira título de 256 terminando em `…`, com o texto inteiro no corpo.
- [x] 1.4 Criar `matchesProblem(row, typed)` e `manualProblemsAvailable(manual, issues, repoRoot)` (D2). Verificar com teste:
  - `git.ts` acha pela evidência, e `crítica` pela urgência;
  - o total sai 0 para `none`, `failed`, raiz diferente, manual sem problemas e `gh` sem login;
  - o total não é 0 com a lista de issues em `failed` e o repositório conhecido;
  - o total sai 170 no caso normal.

## 2. Leitura das issues ligadas

- [x] 2.1 Em `hooks/issues/gh.ts`, criar `listManualIssues($, cwd, repo)` (D4), com limite de 30 s e a regra de escolha entre várias issues do mesmo id. Verificar com teste, usando o `gh` falso do `tests/world.tsx`:
  - sucesso com uma aberta e uma fechada;
  - duas issues com a mesma marca (vale a aberta de menor número);
  - 501 itens (`isPartial`);
  - falha `HTTP 502`;
  - issue sem marca, que fica sem ligação.
- [x] 2.2 Criar o átomo `manualIssues` em `hooks/issues/state.ts`, com uma leitura por vez, `refreshManualIssues` e `linkManualIssue(id, number)`. Uma releitura que falha mantém o `byId`. Verificar com teste:
  - duas leituras pedidas juntas fazem um só `gh issue list`;
  - depois de uma falha, a ligação anterior continua.

## 3. Vista dos problemas na sub-aba Issues

- [x] 3.1 Acrescentar `issuesView` e `problemCursor` ao `View` (`types/index.d.ts`) e aos padrões, e subir o shape para `view-12` em `hooks/repo.ts`. Trocar de sub-aba põe `issuesView` em `'issues'`. Verificar com teste do cenário "Trocar de sub-aba".
- [x] 3.2 Na sub-aba Issues (`hooks/issues/pane.tsx`), chamar `ensureManual` ao abrir e resolver as duas raízes (D2). Verificar com teste que a raiz do manual com barra final ou link simbólico para a raiz do repositório mostra o botão. Mostrar o `Button` `problemas do manual (<n>)` e armar `m` só quando `manualProblemsAvailable` > 0. Verificar com testes dos quatro cenários de "Botão dos problemas do manual".
- [x] 3.3 Desenhar a lista (D8): linhas clicáveis, detalhe sob o cursor e `nada com «…»` no filtro vazio. Ao abrir, chamar `refreshManual` e `refreshManualIssues`; `m` e `h` voltam. Verificar com testes:
  - ordem;
  - filtro;
  - volta com o cursor de antes;
  - `#41 aberta` e `#41 fechada`;
  - clique numa linha.
- [x] 3.4 `r` na vista relê o manual e as ligações; `o` chama `openPage` (D9). Na releitura, o cursor sumido vai para o primeiro problema, e o manual indisponível mostra `o manual não está disponível`. Verificar com testes:
  - `o` no 03 chama `xdg-open` com `.../manual_tecnico/modulos/03-git.html`;
  - o problema some depois do `r`;
  - o manual passa a `none` com a vista aberta.

## 4. Rascunho e publicação

- [x] 4.1 Em `hooks/issues/draft.tsx`, aceitar a origem `manual:<id>`:
  - o primeiro `a` abre o campo com `problemDraft`;
  - em problema ligado, arma antes `manual-dup:<id>` (D7);
  - com rascunho de outra origem, passa pelo `substituir rascunho?`;
  - o limite do corpo desconta a marca (D5).
  Verificar com testes dos cenários de "Rascunho da issue de um problema", "Limite do corpo com a marca" e "Confirmação de duplicada" (incluindo "Cursor muda entre os toques").
- [x] 4.2 Fazer `createIssue` (`hooks/issues/gh.ts`) aceitar `labels?: string[]` (`--label`), sem mudar a busca da falha ambígua. Verificar com teste que a chamada leva `--label manual-tecnico`, que a falha ambígua ainda acha a issue pelo título, e que a nova issue comum segue sem `--label`.
- [x] 4.3 Publicar a origem `manual:<id>` seguindo os passos 1 a 5 do D6. Verificar com testes:
  - rótulo novo;
  - rótulo `Manual-Tecnico` existente (nenhum create);
  - create do rótulo falhando com o rótulo ausente (nenhuma issue, texto mantido);
  - create falhando com o rótulo presente na segunda listagem (a issue é criada);
  - marca no fim do corpo e fora do campo;
  - "Outra pessoa criou a issue antes";
  - "Releitura falha depois de criar";
  - a falha da issue faz a próxima publicação conferir o rótulo de novo.
- [x] 4.4 Bloquear `a` com as três mensagens do requisito "Sem conferir as ligações, não cria" (lendo, falhou, mais de 500). Verificar com testes:
  - durante a leitura, nenhum `gh issue create`;
  - depois de `HTTP 502`, nenhum `gh issue create`;
  - depois de um `r` bem-sucedido, o campo abre;
  - com 501, nenhum `gh issue create`;
  - num problema ligado, com a leitura falha, o `a` mostra o bloqueio e não a confirmação de duplicada.

## 5. Teclas, documentação e conferência

- [x] 5.1 Acrescentar `m` a `TAB_KEYS.issues` em `hooks/tabs.ts` (D10). Mostrar no rodapé e na ajuda da vista as teclas de "Teclas da lista de problemas do manual". Verificar pelo teste "every key a tab draws in CODE is in the map" e por testes dos cenários "m na ajuda" e "Rodapé da lista".
- [x] 5.2 Documentar em `mods/ec-studio/README.md` o parágrafo na seção "Sub-aba Issues" e a linha de `m` na tabela de teclas. Verificar com `node scripts/check-docs.mts` (o mesmo do `release.sh`) sem erro.
- [x] 5.3 Rodar `claude plugin test` em `mods/ec-studio` e `claude plugin validate`, com 0 falhas.
- [x] 5.4 Fazer a prova de ponta a ponta com o `gh` logado da pessoa, num repositório de teste novo, privado, na conta dela (por exemplo `ec-studio-teste-manual`), nunca no `ec-studio-claude`.
  - Antes, confirmar com a pessoa a criação do repositório e das issues.
  - Usar sempre `-R` explícito.
  - Copiar um manual pequeno com um problema repetido em dois módulos.
  - Checar que o rótulo é criado, que a issue sai com a marca e que o problema mostra `#n aberta`.
  - Checar que o mesmo texto no outro módulo continua sem issue, e que um segundo `a` pede a confirmação de duplicada.
  - Registrar o resultado em `VERIFY.md` e apagar o repositório de teste com a confirmação da pessoa.
