# Tasks

Regra de pronto para toda tarefa com teste: cada `#### Scenario` de `specs/github-issues/spec.md` que a tarefa cobre tem um teste com o nome do cenário em `mods/ec-studio/tests/spec.test.tsx`, que já simula o `gh` (`world`). Os testes rodam com `claude plugin test mods/ec-studio`.

## 1. Funções puras

- [x] 1.1 `splitIssueText` (D1) em `issues/gh.ts`. Verificar com testes de título com corpo, só título, linhas em branco no começo e texto vazio.
- [x] 1.2 `issueFromIntent` (D5) em `spec/parse.ts`. Verificar com testes de INTENT.md completo, sem `## Problema`, com comentários HTML e sem título (cai no nome da change).
- [x] 1.3 `addIssue` (D6) em `spec/parse.ts`. Verificar com testes de lista inline, `[]`, `[ 12 , ]`, lista YAML com e sem aspas, sem `issues`, sem frontmatter, número repetido, `\r\n` preservado (com `toSave`) e `undefined` para comentário na linha, escalar e frontmatter sem fechamento.

## 2. Nova issue na sub-aba Issues

- [x] 2.1 `View.issueDraft`, `issueDraftFor` e `issueTodo` em `types/index.d.ts` e `repo.ts`, com o `shape` de `view` um número acima do vigente (D2). Verificar com os testes existentes verdes.
- [x] 2.2 `createIssue` (D4) em `issues/gh.ts`, e no `world` do teste o mock de `gh issue create`, que acrescenta a issue nova à lista devolvida pelo `gh issue list` seguinte, e o de `gh issue list --author @me --search`. Verificar com um teste do argv (`-R`, `--title=`, `--body=`, inclusive um título começado por `-`), do número lido da URL, de uma saída sem URL e da busca da falha ambígua.
- [x] 2.3 Campo, `a`, botão `nova issue` e os dois toques em `issues/pane.tsx` (D3). Verificar com os cenários "Guardar sem publicar", "Desistir da issue", "Issue criada" (com um filtro ativo antes, que é limpo), "Título vazio", "Título longo demais" e "a durante a criação", e testes do clique no botão `nova issue`, do título cortado em 40 no rótulo, dos limites de 256 e 65536 e do `· menciona @a` no rótulo.
- [x] 2.4 Falhas (D4 e estados da sub-aba). Verificar com os cenários "Sem permissão", "Issues desativadas" e "Tempo esgotado com issue criada", e um teste de tempo esgotado sem issue achada (falha, texto guardado).
- [x] 2.5 `TAB_KEYS.issues` com o `a` e o README (Sub-aba Issues). Verificar com o cenário "a na ajuda" e `node scripts/check-docs.mts`.

## 3. Nova issue a partir de uma change

- [x] 3.1 `a` nas sub-abas Changes e Detalhe (`spec/changes.tsx`, `spec/tab.tsx`), com o campo preenchido pelo INTENT.md, o rótulo `e ligar a <change>` e a substituição de rascunho de outra origem com dois toques (D2). Verificar com os cenários "Campo preenchido", "Change sem INTENT.md", "Sem change selecionada", "Sem gh na change" e "Substituir rascunho", e um teste de reabrir na mesma change com o INTENT.md mudado (texto antigo) e depois do campo esvaziado (texto novo).
- [x] 3.2 Gravar o número em `issues` depois de criar (D6), na change gravada ao abrir o campo, com a linha fixa `issueTodo` para os casos que não gravam. Verificar com os cenários "Lista inline", "Seleção trocada durante a criação", "Forma não reconhecida", "Falha ao gravar" e "INTENT.md em edição", e um teste de saída do `gh` sem número na origem change.
- [x] 3.3 `TAB_KEYS.spec` com o `a` e o README (seção Specs e o vínculo pelo INTENT.md). Verificar com `node scripts/check-docs.mts` e o teste "every key a tab draws in CODE is in the map".

## 4. Integração

- [x] 4.1 Rodar `claude plugin validate mods/ec-studio`, `claude plugin test mods/ec-studio` e `node scripts/check-docs.mts`; pronto quando os três passam.
- [x] 4.2 Num Claude Code real, criar uma issue solta e uma a partir de uma change num repositório de teste do GitHub (nunca `eusener/ec-studio-claude`), e anotar em `openspec/changes/create-github-issue/VERIFY.md` os passos, o esperado, o visto e passou/falhou de cada caminho, apagando as issues de teste depois.

## Ordem

O código da sub-aba Issues já existe no `main` (a `port-ec-studio-claude-code` está com 53 de 57 tarefas). A implementação pode começar já; só o arquivamento espera o da `port-ec-studio-claude-code`.

## Workflow follow-up

- Arquivar `port-ec-studio-claude-code` antes desta change (`depends_on`).
- Publicar com `scripts/release.sh minor`.
