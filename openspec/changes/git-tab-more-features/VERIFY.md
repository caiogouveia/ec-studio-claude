# Verificação: git-tab-more-features

## Verificação automática (tarefa 10.1)

Em 2026-12-18:

| Verificação | Resultado |
|---|---|
| `claude plugin validate mods/ec-studio` | passou (com o aviso de sempre sobre a linha de instalação do README) |
| `claude plugin test mods/ec-studio` | 214 passaram, 0 falharam |
| `node scripts/check-docs.mts` | `docs match tabs.ts (7 chords, 37 keys)` |
| `node scripts/check-merge-preview.mts` | a previsão acha os conflitos e o merge limpo; árvore, índice, HEAD e refs iguais antes e depois |
| `openspec validate git-tab-more-features --strict` | válida |

O teste "Sem tecla duplicada por contexto" (`tests/git-more.test.tsx`) percorre com `j` todas as posições do cursor: branch local, branch remoto, arquivo, conflito, commit, tag, a faixa de uma operação e o menu de um arquivo. Um `tabKey` que perde a tecla para outro registra a disputa, e o teste exige nenhuma. Ele foi conferido com uma disputa injetada de propósito, que ele pegou.

## Sessão real (tarefa 10.2)

Claude Code 2.1.352, num tmux de 200 × 50, com o mod carregado por `claude --plugin-dir mods/ec-studio` e o `ec-studio@ec-studio` instalado desligado (`--settings`). As teclas foram mandadas com `tmux send-keys`, e a tela foi lida com `capture-pane`. Os cliques foram mandados como sequências de mouse SGR (`ESC [ < 0 ; coluna ; linha M` e `m`), que o Claude Code recebe porque liga o mouse.

O repositório era temporário (`$CLAUDE_JOB_DIR/tmp/v102/app`), e o único remoto dele era um `git init --bare` também temporário (`v102/remote.git`). O `origin` deste projeto não foi tocado. Sem herdr na sessão, o Helix abre pelo `xdg-terminal-exec`. Um `xdg-terminal-exec` falso no PATH só registrava o pedido, para nenhuma janela abrir na área de trabalho. O clone usou o repositório público `octocat/Hello-World`.

| Item da issue #1 | Passos | Esperado | Visto | Teclado | Clique |
|---|---|---|---|---|---|
| Apagar a branch remota | `feat/remota` só no remoto; cursor nela, `d`, `d` | rótulo com o nome e o remoto; só o segundo `d` apaga | `apagar feat/remota no origin? d de novo`; o remoto ficou só com `feat/x` e `main` | passou | **falhou**: não há botão; apagar a remota só existe pelo `d` |
| `fetch --prune` e `[gone]` | `feat/g` enviada e apagada no remoto; depois `feat/x` apagada no remoto por fora e `t` | as locais sem upstream mostram `[gone]` | `feat/g [gone]` na primeira leitura; `feat/x [gone]` logo depois do `t` | passou | passou: o botão `fetch` é o mesmo do `t` |
| Limpar as mescladas | `limpar mescladas`; linha `feat/a` `l`, `l`; `todas` `l`, `l` com duas `[gone]` não mescladas; `feat/g` `l`, `l`, `l` | lista com o motivo; contidas no principal saem; não contidas são recusadas e armam `forçar` | lista `feat/a · mesclada`, `feat/g · [gone]`, `feat/x · [gone]` (sem `feat/clean`, com commit próprio); `feat/a` apagada; `todas` armou `apagar 2 branches (feat/g, feat/x)? l de novo` e disse `0 apagadas, 2 recusadas`; `feat/g` armou `apagar`, depois `forçar feat/g (-D)? l de novo`, e saiu | passou | passou: abrir a lista e apagar `feat/x` (já `mesclada · [gone]`) com dois cliques; a lista ficou com `não há branches para limpar` |
| Upstream | `upstream` na linha do `main`; `origin/release` (não existe) e depois `origin/main` (existe) | novo: push com upstream; existente: passa a acompanhar, sem push | campo veio com `origin/main`; `main enviado como release no origin, e acompanhado`; depois `main agora acompanha origin/main` | passou | passou: o clique abre o campo, que veio preenchido; confirmar é o Enter do campo |
| Clonar | `clonar`, `octocat/Hello-World`; de novo o mesmo alvo | clone ao lado do repositório principal, com o caminho; pasta existente recusada | `clonado em …/v102/Hello-World` (pelo `gh`); segunda vez: `…/Hello-World já existe: nada foi clonado` | passou | passou: o clique abre o campo |
| Prever conflitos | `v` em `feat/x` e em `feat/clean`; `status --porcelain`, `ls-files -s`, `rev-parse HEAD` e `for-each-ref` antes e depois | arquivos em conflito ou "sem conflitos", sem mudar o repositório | `merge de feat/x: 2 conflitos previstos: b.ts, src/a.ts`; `merge de feat/clean: sem conflitos previstos`; repositório igual antes e depois | passou | **falhou**: o menu do `v` não tem botão que o abra; as escolhas dele são clicáveis depois de aberto |
| Agente: resolver todos os conflitos | merge de `feat/x` (dois toques), parado em conflito; cursor em `continuar`, `y` | pedido no prompt, com os dois lados, os commits, os arquivos e "não faça commit", sem enviar | `Resolva todos os conflitos do merge de feat/x em main: @b.ts @src/a.ts …` com os commits de cada lado e `não faça commit nem continue o merge`; nada enviado | passou | passou: num merge de `feat/y` feito por cliques, `agente: resolver tudo` pôs o mesmo pedido, com `@c.ts` |
| Agente: revisar o merge | conflitos resolvidos; `y` na faixa | pedido de revisão no prompt, sem enviar; o merge continua esperando | `Revise o merge de feat/x em main, que espera continuar. Rode git diff HEAD … git diff MERGE_HEAD …`; nada enviado | passou | passou: botão `agente: revisar` |
| Mensagem do merge com IA | `m` com o merge à espera; `continuar` | mensagem do que entra, sem coautoria; `continuar` a usa | campo: `feat: incorpora feat/x com ajustes em a, b e c`; o commit de merge `67ccadb` (pais `d30886d` e `4269f92`) saiu com ela, e o campo ficou vazio | passou | passou: `gerar` deu `feat: incorpora c do y ao main`, e `continuar` fez o merge `35c2a9b` com ela |
| Cherry-pick | `v` em `feat/clean`, `cherry-pick`, `l`, `l` em `618754d` | lista do que falta; dois toques aplicam | `commits de feat/clean que main não tem` com `618754d feat: limpo`; `cherry-pick 618754d? l de novo`; commit `291417f feat: limpo` | passou | passou **depois do `v`**: `cherry-pick` e o commit de `feat/z` com dois cliques (`78dc145 feat: z`); abrir o menu do `v` não tem clique |
| Revert | `l` no commit de merge `67ccadb`, `reverter`; depois `291417f`, `reverter` duas vezes | merge recusado com o motivo; o outro revertido num commit novo | `revert de merge não é suportado aqui`; `reverter 291417f? l de novo`; `007bdb9 Revert "feat: limpo"` | passou | passou: clique na linha do commit e dois em `reverter` (`462264d revertido num commit novo`). Na primeira tentativa, com mudanças locais, o git recusou (`erro: suas alterações locais seriam sobrescritas por revert.`): era o esperado |
| Emendar | `d.ts` em stage, `fix: desfaz o limpo e cria d` no campo, `emendar` duas vezes; depois `s` (push), algo em stage e `emendar` | junta o stage e troca a mensagem; um commit enviado é recusado sem armar | `emendar com a mensagem do campo? l de novo`; `134f312 fix: desfaz o limpo e cria d`, com `d.ts`; campo vazio; depois do push: `o commit já foi enviado (está num branch remoto)`, sem armar | passou | passou: o botão `emendar` do menu do commit, que a linha abre pelo clique, como o `reverter` |
| Tags: criar, listar, enviar | `nova tag` `v1.0.0`; de novo `v1.0.0`; `enviar` | tag leve no HEAD; repetida recusada; enviada ao `origin` | `v1.0.0` na lista; `a tag v1.0.0 já existe`; `v1.0.0 enviada ao origin`, e o remoto tem `v1.0.0` | passou | passou: `nova tag` e `enviar` pelo clique (`v2.0.0` chegou ao remoto) |
| Histórico do arquivo | `src/a.ts` mudado; `v` na linha, `histórico` | arquivo da sessão com os commits do arquivo, aberto no Helix | `…/git/src__a.ts.history.diff` com `commit d30886d  2026-12-18  Teste` e o diff; `hx` pedido nesse arquivo | passou | passou **depois do `v`**: `histórico` de `b.ts` pelo clique; abrir o menu do arquivo não tem clique |
| Blame do arquivo | `blame` no mesmo menu; `blame` em `e.ts` (novo, só em stage) | arquivo anotado aberto no Helix; sem commits, recusa | `…/git/src__a.ts.blame.txt` com `06c0841 (Teste 2026-12-18 1) export const a = 2`; `e.ts ainda não tem commits` | passou | passou depois do `v`, como o histórico |

## Achados da sessão real

- **Faltam caminhos por clique.** O INTENT pede cada item "pelo teclado e pelo clique". Três aberturas só existem pela tecla:
  - `d` num branch remoto;
  - `v` num branch (previsão, merge, cherry-pick);
  - `v` num arquivo (histórico, blame).

  A linha do branch e a do arquivo já têm um clique próprio (trocar de branch; stage ou unstage). A spec e o design (D1) definiram essas ações só por tecla. Fechar a lacuna pede um botão novo ou outro gesto, o que fica para decidir.
- **O defeito do `.` apareceu de novo.** É o mesmo já registrado na change `port-ec-studio-claude-code`. Um texto digitado no CODE, quando o campo não tinha aberto, fez o `.` abrir o Workbench como uma aba escondida na doca, e o `2` trocar para a aba Diffs. Teclar `.` de novo fechou a aba. Não é desta change.
- **A legenda se sobrepõe.** Na sessão real, a legenda do CODE na aba Git mostrou `c: commitlim: mensagem` e `c: commitesm: mensagem`, como se a palavra `limpar mescladas` ou outra deixasse resto ao lado de `commit`. Parece um resto de desenho do motor, não do texto do mod, porque a legenda certa (`c: commit`, `m: mensagem`) aparece nos testes. Não foi investigado mais a fundo.
