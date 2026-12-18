# Tasks

Regra de pronto para toda tarefa com teste: cada `#### Scenario` de `specs/git-workflow/spec.md` que a tarefa cobre tem um teste com o nome do cenário, em `mods/ec-studio/tests/git.test.ts` (operações, com o executor `Git` falso) ou `pane.test.tsx` (painel). Cada grupo que cria operações tem também um teste de falha delas: a primeira linha da mensagem aparece e o armado é desfeito (requisito "Falhas das ações novas", D14). Os testes rodam com `claude plugin test mods/ec-studio`.

## 1. Estado, remotos e menus de linha

- [x] 1.1 Acrescentar a `types/index.d.ts` e aos padrões de `repo.ts` os campos do D12 e subir o `shape` de `view` e de `repo` um número acima do vigente. Verificar com `claude plugin test mods/ec-studio` sem regressões e um teste que lê um estado salvo com o shape anterior e recebe os padrões.
- [x] 1.2 Ler `remotes` e `upstreamRemote` em `repo.ts` e escrever `defaultRemote` e `splitRemoteRef` (maior prefixo) do D13. Verificar com o cenário "Repositório sem remoto" (via `defaultRemote`) e testes de `splitRemoteRef` com `origin/feat/x`, `team/up/feat/x` e um remoto inexistente.
- [x] 1.3 Implementar o `rowMenu` do D2: abrir um menu fecha o outro (inclusive o `mergeMenu`), e `h`/`esc` fecham. Verificar com um teste de painel que abre o menu de um commit, depois o de um branch, e confere que só o último está aberto.
- [x] 1.4 Escrever o teste de teclas por contexto do D1 (branch local, remoto, arquivo, conflito, commit, tag, faixa), que começa verde com as posições de hoje e é estendido por cada grupo seguinte. Verificar com o cenário "Sem tecla duplicada por contexto".

## 2. Branches: remota, [gone], limpeza e upstream

- [x] 2.1 `deleteRemoteBranch` em `git.ts` e `d` num branch remoto em `branches.tsx` (D3: armado `rdel:<ref>`, rótulo `apagar <nome> no <remoto>? d de novo`, toast com o hash). Verificar com os cenários "Apagar a branch remota", "Recusa do remoto" e "Remoto com barra no nome".
- [x] 2.2 Ler `mainBranch` (sem cair no branch atual) e `gone` em `repo.ts` e mostrar `[gone]` na linha do branch local. Verificar com o cenário "Branch apagada no remoto" e testes de `parseGone` com saídas `[gone]`, `[ahead 1]` e vazia, e de `mainBranch` vazio sem `main`/`master`/`<remoto>/HEAD`.
- [x] 2.3 Lista de limpeza (D3): cálculo com motivos, exclusões (atual, principal, mesmo commit do principal), releitura enquanto aberta, recusa sem principal. Verificar com os cenários "Branch recém-criada" e "Nada a limpar", e testes de que o atual e o principal nunca entram e de que um fetch com a lista aberta a atualiza.
- [x] 2.4 Apagar da lista: linha (`cldel`/`clforce`, decidido por `merge-base --is-ancestor` contra o principal) e `todas` com a lista armada comparada no segundo toque. Verificar com os cenários "Limpar todas", "Limpeza parcial", "Lista mudou" e "Limpeza fora do principal", conferindo os rótulos armados.
- [x] 2.5 `setUpstream` (D4) e o botão `upstream` na linha do branch atual, com o campo preenchido pelo D13. Verificar com os cenários "Trocar o upstream" e "Upstream novo", e um teste com remoto inexistente recusado sem rodar `ls-remote`.
- [x] 2.6 Teste de falha do grupo (push `--delete` recusado já coberto; `ls-remote` sem rede no upstream) e estender o teste 1.4 com o branch remoto.
- [x] 2.7 Atualizar no `tabs.ts` as palavras de `d` e no README a seção da aba Git (branch remota, `[gone]`, limpar, upstream, remoto padrão). Verificar com `node scripts/check-docs.mts`.

## 3. Clonar

- [x] 3.1 `cloneTarget(alvo, base, hasGh)` puro em `git.ts` (D5: alvos aceitos, nome sanitizado, `gh` ou `git`, `--` antes do alvo) e `clone` com tempo de 10 min. Verificar com testes de `dono/repo`, `https://github.com/…` com e sem `gh`, `git@github.com:…` e `ssh://git@github.com/…` (pelo `gh`), `git@gitlab.com:…`, `.git` no fim e os cenários "Nome curto sem gh" e "Alvo recusado".
- [x] 3.2 Botão e campo `clonar` na seção Sincronizar e no estado sem repositório, destino ao lado do repositório principal (também numa worktree), recusa de pasta existente, linha `clonado em <caminho>`. Verificar com os cenários "Clone pelo nome curto" e "Pasta já existe", um teste numa worktree e um na pasta sem git.
- [x] 3.3 Teste de falha do clone (primeira linha, campo mantém o texto, aviso do caminho se a pasta sobrou).
- [x] 3.4 Documentar `clonar` no README (seção da aba Git e o estado sem repositório). Verificar com `node scripts/check-docs.mts`.

## 4. Previsão de conflitos e merge sem commit

- [x] 4.1 `previewMerge` em `git.ts` (D6), com os resultados sem conflitos, arquivos e `unsupported`. Verificar com testes das saídas 0, 1 com dois arquivos e `usage:` de um git antigo, e um teste num repositório git real temporário que compara antes e depois `status --porcelain`, `ls-files -s`, `rev-parse HEAD` e `for-each-ref`.
- [x] 4.2 Disparar a previsão ao abrir o menu do `v` (20 s), com `prevendo…`, o rótulo `merge de <branch>` e a limpeza ao fechar ou mudar o HEAD. Verificar com os cenários "Conflitos previstos", "Sem conflitos" e "Git sem merge-tree", um teste de tempo esgotado e um de que o render não roda `merge-tree`.
- [x] 4.3 `--no-commit` em `MergeMode` e `MERGE_CHOICES` (`merge --no-commit --no-ff`). Verificar com o cenário "Merge sem commit".
- [x] 4.4 Documentar a previsão e `--no-commit` no README (menu do `v`). Verificar com `node scripts/check-docs.mts`.

## 5. O agente no merge

- [x] 5.1 `readSides` e `resolveAllAsk`/`mergeReviewAsk` em `agent.ts` (D7). Verificar com testes do texto: merge (os dois branches e até 20 commits de cada lado), rebase (destino, branch e commit da vez), cherry-pick e revert (o commit e o branch), todos com "não faça commit".
- [x] 5.2 Linhas `agente: resolver tudo` e `agente: revisar` na faixa e o `y` fora das linhas de arquivo (regra do D1). Verificar com os cenários "Merge com três conflitos", "Cherry-pick com conflito", "y numa linha de arquivo" e "Revisar antes de continuar", conferindo que `$.prompt.submit` nunca é chamado, e estender o teste 1.4 com a faixa.
- [x] 5.3 Atualizar no `tabs.ts` as palavras de `y` e no README a faixa da operação. Verificar com `node scripts/check-docs.mts`.

## 6. Mensagem do commit de merge

- [x] 6.1 `generateMergeMessage` (D8), com o prompt de merge e o contexto da change de `feat/<change>`. Verificar com um teste do prompt (commits, resumo, objetivo da change, limite de 30 commits) e de que a resposta passa por `cleanMessage` (sem `Co-Authored-By`).
- [x] 6.2 `m` com o merge à espera e o `messageOp` do D8; `continuar` usa o campo só com `messageOp === 'merge'`. Verificar com os cenários "Merge da branch de uma change", "Continuar com a mensagem do campo" e "Mensagem esquecida no campo", um teste de `--squash` em que `m` gera a mensagem do diff em stage, o cenário "m com conflitos abertos" e um teste de Enter no campo com o merge à espera (commit de merge com aquela mensagem).
- [x] 6.3 Documentar no README o `m` durante um merge e o `continuar` com mensagem. Verificar com `node scripts/check-docs.mts`.

## 7. Commits: revert, amend e cherry-pick

- [x] 7.1 Linhas de "Últimos commits" acionáveis (`log:<hash>`) com o menu do commit. Verificar com o cenário "Menu do commit" e estender o teste 1.4 com o commit.
- [x] 7.2 `revertCommit` (D9), com recusa de commit de merge e conflito pela faixa. Verificar com o cenário "Reverter" e testes do rótulo armado com o hash, da recusa de merge e de um conflito que abre a faixa `revert`.
- [x] 7.3 `amend` com as recusas e o rótulo do D9. Verificar com os cenários "Emendar com mensagem nova", "Commit já enviado" e "Nada a emendar", e testes com o campo vazio (`--no-edit`, rótulo `mantendo a mensagem`), com operação em andamento e com HEAD solto.
- [x] 7.4 Escolha `cherry-pick` no menu do `v`: sub-lista de `HEAD..<branch>` (20) e `cherryPick` com dois toques. Verificar com o cenário "Cherry-pick de um commit", um teste de lista vazia ("nada a trazer") e um de conflito que abre a faixa `cherry-pick`.
- [x] 7.5 Documentar no README o menu do commit, o cherry-pick e o limite do "já enviado" (remotos conhecidos desde o último fetch). Verificar com `node scripts/check-docs.mts`.

## 8. Tags

- [x] 8.1 Ler as tags em `repo.ts` e `createTag`/`pushTag` em `git.ts` (D10, remoto do D13). Verificar com testes do parse, de nome inválido, do cenário "Tag repetida" e do cenário "Falha de rede ao enviar uma tag".
- [x] 8.2 Seção `Tags` com `nova tag` (campo) e `enviar` por tag. Verificar com o cenário "Criar e enviar", um teste sem tags (só o botão) e estender o teste 1.4 com a tag.
- [x] 8.3 Documentar a seção Tags no README. Verificar com `node scripts/check-docs.mts`.

## 9. Histórico e blame

- [x] 9.1 `fileHistory` e `fileBlame` em `git.ts` (D11), com o corte de 5000 linhas e a recusa de arquivo sem commits. Verificar com testes de saída, do corte e do cenário "Arquivo sem commit".
- [x] 9.2 `v` numa linha de arquivo abre o menu `histórico`/`blame`; cada escolha grava o arquivo da sessão e abre no Helix. Verificar com o cenário "Histórico", conferindo o caminho gravado (`…/git/<slug>.history.diff`) e o `hx` aberto, e estender o teste 1.4 com o arquivo.
- [x] 9.3 Atualizar no `tabs.ts` as palavras de `v` e no README o histórico e o blame. Verificar com `node scripts/check-docs.mts` e o cenário "Ajuda da aba Git".

## 10. Integração

- [x] 10.1 Rodar `claude plugin validate mods/ec-studio`, `claude plugin test mods/ec-studio` e `node scripts/check-docs.mts`; pronto quando os três passam, com o teste de teclas por contexto (1.4) cobrindo as sete posições.
- [x] 10.2 Num Claude Code real, num repositório temporário cujo único remoto é um repositório `git init --bare` também temporário (nunca o `origin` deste projeto), percorrer cada item da issue #1 pelo teclado e pelo clique. Clonar usa um repositório público qualquer, numa pasta temporária. Pronto quando `openspec/changes/git-tab-more-features/VERIFY.md` tem uma linha por item da issue com: passos, resultado esperado, resultado visto e passou/falhou.

## Workflow follow-up

- Arquivar `port-ec-studio-claude-code` antes desta change (`depends_on`).
- Publicar com `scripts/release.sh minor`.
- Ao arquivar, fechar a issue #1 pela sub-aba Issues (`x`, dois toques).
