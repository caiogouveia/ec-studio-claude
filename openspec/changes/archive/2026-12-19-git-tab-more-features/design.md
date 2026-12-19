# Design

## Context

Motivação em `proposal.md`, requisitos em `specs/git-workflow/spec.md`. O ponto de partida é a aba Git que a change `port-ec-studio-claude-code` construiu:

- `hooks/git.ts` tem as operações como funções puras sobre um executor `Git` injetável (`gitIn`), que devolvem o `Ran` do git; os toasts, os dois toques e a releitura ficam com o painel.
- `hooks/repo.ts` lê o repositório num `Promise.all` (status, worktrees, branches, operação, stash, log) e grava o átomo `repo`. O render nunca chama o git.
- `pane/git.tsx` monta a aba; `branches.tsx`, `conflicts.tsx`, `stash.tsx` (stash e últimos commits) e `trees.tsx` são as seções.
- As teclas são contextuais: cada seção registra as suas com `tabKey` conforme a linha do cursor (`br:`, `tree:`, `staged:`, `c-*:`, `rm:`). O `v` num branch abre um menu de linha (`mergeMenu`) cujas escolhas são linhas acionáveis (`mg:<modo>:<branch>`), confirmadas com dois toques.
- `confirmed($, chosen, key)` implementa os dois toques com `chosen.armed`. `toldConflicts` decide se uma falha é conflito (vai à faixa) ou erro (toast com a primeira linha).
- `agent.ts` tem `toPrompt` (preenche, nunca envia) e os pedidos `conflictAsk` e `reviewAsk`.
- `generateMessage` chama `$.model.complete` com o `SYSTEM` de Conventional Commits e o contexto da change (`specContextOf`).
- O `hx` abre arquivos com `openHelix(root, path)`; a leitura de issue já grava um Markdown em `modeDir(XDG_RUNTIME_DIR, sessão)` e o abre assim.

Restrição que molda o resto: das letras minúsculas, só `f` está livre na aba Git, e o teste do mapa exige dígito, minúscula ou pontuação ASCII.

## Goals / Non-Goals

**Goals:**
- Nenhuma letra nova na aba Git: as ações novas reaproveitam letras com sentido no contexto, ou ficam em menus de linha, no padrão do `v`.
- Toda operação nova em `git.ts` no mesmo formato (função sobre `Git`, devolve `Ran` ou um resultado com `kind`), testável sem UI.
- Nada de git no render: o que a aba mostra de novo (tags, `[gone]`, previsão, commits do outro branch) é lido por `repo.ts` ou por uma ação, e guardado em estado.

**Non-Goals:**
- Desfazer os comportamentos de hoje (`t` continua `fetch --all --prune`; `s` continua `push -u` sem upstream).
- Cache de previsões de merge entre aberturas do menu.

## Decisions

### D1. Teclas: contexto em vez de letras novas
| Contexto do cursor | Tecla | Hoje | Novo |
| --- | --- | --- | --- |
| branch remoto (`br:origin/x`) | `d` | nada | apaga no remoto, dois toques |
| linha de arquivo (`tree:`, `staged:`) | `v` | nada | menu `histórico` / `blame` |
| faixa da operação, fora de linha de arquivo | `y` | nada | `agente: resolver tudo` ou `agente: revisar` |
| durante um merge | `m` | mensagem do diff em stage | mensagem de merge |
| commit da lista (`log:<hash>`) | `l` | (linha não acionável) | abre o menu do commit |

Regra exata do `y` novo: ele só é registrado por `conflictsOf` quando há operação à espera **e** o cursor não está numa linha de arquivo (`tree:`, `staged:`, `c-*:`). Hoje o `y` só existe nas linhas de arquivo, então em nenhuma posição os dois disputam a tecla. A faixa ganha duas linhas acionáveis (`op-agent-all`, `op-agent-review`), alcançáveis por `j`/`k`, e o `y` vale com o cursor nelas ou em qualquer outra linha que não seja de arquivo (branch, tag, commit). O `l` nas linhas de commit não é sentido novo: é o "aciona a linha" comum, agora numa linha que antes não era acionável. Um teste percorre as posições do cursor (branch local, remoto, arquivo, conflito, commit, tag, faixa) e confere que os `tabKey` registrados em cada uma têm teclas únicas.

No mapa (`TAB_KEYS.git`), as palavras de `d`, `v` e `y` mudam para cobrir os dois sentidos ("deletar branch (remota: no remoto)", "merge/rebase, ou histórico no arquivo", "envia ao agente (na faixa: todos os conflitos)"); `m` fica "gera a mensagem". Limpar mescladas, upstream, clonar, nova tag e enviar tag são botões, alcançáveis por `j`/`k` e `l` como `renomear` e `nova branch` hoje.

Alternativas: pontuação (`,` `;` `'`) para histórico, blame, tags e clonar. Rejeitada: não tem mnemônico e briga com o `@` e o `-` já usados. Um prefixo (`g` + letra): `g` é comum. Usar o `f` livre para uma ação só: guardado para um uso futuro mais frequente.

### D2. Menus de linha
O átomo `view` ganha um campo genérico `rowMenu: string` (vazio, `log:<hash>`, `file:<path>`, `cherry:<branch>`), no lugar de um campo por menu; o `mergeMenu` atual continua para o menu do branch. As escolhas são linhas acionáveis com chave própria (`cm:revert:<hash>`, `cm:amend:<hash>`, `fm:log:<path>`, `fm:blame:<path>`, `cp:<hash>`), registradas com `act`, como as do merge. Abrir um menu fecha o outro.

### D3. Branch remota e limpeza
- `deleteRemoteBranch(git, remoteRef, remotes)` separa `team/up/feat/x` em remoto e nome pelo **maior prefixo** que é um remoto de `git remote` (D13), não pelo primeiro `/`, e roda `push <remoto> --delete refs/heads/<nome>` (120 s), que não confunde nome com opção. Antes, lê o hash da ref remota para o toast (`apagado; era <hash>`). O armado é `rdel:<ref>`. A linha `<remoto>/HEAD` nunca chega à lista (`parseAllBranches` já a filtra), e `deleteRemoteBranch` recusa o nome `HEAD` por garantia.
- Branch principal: `refs/remotes/<remoto>/HEAD` (`symbolic-ref --short`), senão um `main` local, senão `master`. Sem nenhum, `mainBranch` fica vazio e `limpar mescladas` recusa ("sem branch principal"); nunca cai no branch atual. Lido em `repo.ts`.
- `[gone]`: `for-each-ref refs/heads --format=%(refname:short)%09%(upstream:track)`, linhas com `[gone]`, no `Promise.all` de `repo.ts` a cada leitura.
- Lista de limpeza: `branch --merged <principal> --format=%(refname:short)%09%(objectname)`, menos o atual, o principal e as cujo commit é o mesmo do principal (recém-criadas); mais as `[gone]`, cada uma com o motivo (`mesclada`, `[gone]`, `mesclada · [gone]`). Calculada ao abrir `limpar mescladas` e de novo a cada leitura do repositório enquanto a lista está aberta (o `--merged` só roda nesse caso).
- Linhas `cl:<branch>`; o primeiro `l` arma `cldel:<branch>` (`apagar <branch>? l de novo`), o segundo apaga. O `-d` do git confere o upstream da branch ou o HEAD, não o principal, então a lista não depende dele: no segundo toque, `merge-base --is-ancestor <branch> <principal>` decide. Contida no principal: `branch -D`, seguro porque nenhum commit se perde. Não contida (uma `[gone]` com trabalho próprio): recusa e arma `clforce:<branch>` (`forçar <branch> (-D)? l de novo`).
- `todas` (`cl-all`): o armado guarda a lista vista (`clall:<nomes ordenados>`), e o rótulo diz `apagar <N> branches (<até 3 nomes>, …)? l de novo`. No segundo toque, a lista atual é comparada com a armada; diferente, desarma, avisa "a lista mudou" e mostra o rótulo novo. Igual, aplica a mesma regra a cada uma e diz `N apagadas, M recusadas`. Uma não contida no principal só sai pelo `forçar` da própria linha, uma a uma.

Alternativa: `todas` com `-D`. Rejeitada: uma `[gone]` com commits nunca enviados se perderia.

### D4. Upstream
`setUpstream(git, branch, target)`: com `target` em `remoto/nome` e `ls-remote --exit-code --heads <remoto> <nome>` dizendo que existe, `branch --set-upstream-to=<target>`; senão `push -u <remoto> HEAD:<nome>`. O campo vem preenchido com o upstream de hoje (`@{u}`) ou `origin/<branch>`. Um remoto que não existe (fora de `git remote`) é recusado antes de qualquer rede. O padrão do campo usa o remoto do D13.

### D5. Clonar
- Destino: `dirname(<raiz do repositório principal>)/<nome>`. A raiz principal é a primeira worktree de `git worktree list` (numa worktree, o repositório principal, não a worktree); sem repositório, `$.session.cwd()/<nome>`. `<nome>` é o último segmento do alvo sem `.git`, e MUST casar `^[A-Za-z0-9._-]+$` e não ser `.` nem `..`.
- Alvos aceitos (`cloneTarget`, puro): `dono/repo` (`^[\w.-]+/[\w.-]+$`), `https://…`, `http://…`, `ssh://…` e `git@host:caminho`. Qualquer outro (começa com `-`, `ext::`, `file://`, caminho local) é recusado antes de rodar. Os comandos passam o alvo depois de `--`: `gh repo clone <alvo> <destino>` e `git clone -- <alvo> <destino>`.
- `gh` (`hasGh` de `issues/gh.ts`) para `dono/repo` e para qualquer forma cujo host é `github.com` (`https://github.com/…`, `ssh://git@github.com/…`, `git@github.com:…`); uma URL do `github.com` sem `gh` vai pelo `git` (o INTENT diz "o `gh` quando ele está instalado"). `dono/repo` sem `gh`: recusa, pedindo URL.
- Falha no meio: o próprio `git clone` apaga a pasta que criou; o painel mostra a primeira linha do erro e, se a pasta de destino ainda existir depois da falha, diz o caminho, sem apagá-la.
- Pasta existente: `$.fs.exists` antes, recusa.
- Tempo: 10 min, com o `busy` da aba ("clonando…").
- Ao terminar: toast com o caminho e uma linha `clonado em <caminho>` na seção. O painel não abre a pasta nem muda a sessão: abrir o clone (outra sessão, `cd`) fica com a pessoa.

O botão aparece na seção "Sincronizar" e no `noRepo`. O `noRepo` passa de texto a um `Box` com o botão e o campo.

### D6. Previsão de conflitos
- `previewMerge(git, branch)`: `merge-tree --write-tree --name-only --no-messages HEAD <branch>`. Saída 0: sem conflitos. Saída 1: a primeira linha é o tree, as seguintes até a linha vazia são os arquivos em conflito. Outra saída, ou stderr com `unknown option`/`usage`: `{ kind: 'unsupported' }` (git < 2.38) ou falha com a primeira linha.
- `merge-tree --write-tree` grava objetos no banco, mas não toca em árvore, índice, HEAD nem refs; os objetos soltos saem no próximo `gc`. A spec diz isso com as mesmas palavras. O teste de 4.1 compara, antes e depois, `status --porcelain`, `ls-files -s` (índice), `rev-parse HEAD` e `for-each-ref` (refs).
- Disparo: ao abrir o menu do `v` (a ação, não o render), com tempo de 20 s. Enquanto roda, `mergePreview.kind = 'running'` (`prevendo…`); tempo esgotado ou git antigo, `unsupported` (`previsão indisponível`). O resultado fica em `mergePreview: { branch, head, kind, files }`, apagado ao fechar o menu ou quando o HEAD lido difere de `head`.
- O texto diz `merge de <branch>: …`: a previsão é do merge. As escolhas de rebase e cherry-pick ficam embaixo, sem previsão própria (o rebase reaplica commit a commit e pode conflitar em pontos diferentes).

### D7. O agente no merge
- `readSides(git, op)` lê, ao apertar, o que cada operação tem:
  - merge: o branch atual e quem entra (`name-rev --name-only MERGE_HEAD`, senão o hash curto); base `merge-base HEAD MERGE_HEAD`; commits `log --oneline -20 <base>..HEAD` e `<base>..MERGE_HEAD`;
  - rebase: o destino (`.git/rebase-merge/onto` ou `rebase-apply/onto`, por `name-rev`), o branch sendo reaplicado (`rebase-merge/head-name`) e o commit da vez (`log -1 --format='%h %s' REBASE_HEAD`); sem listas de commits;
  - cherry-pick e revert: o commit (`CHERRY_PICK_HEAD` ou `REVERT_HEAD`, `%h %s`) e o branch atual; sem listas.
- `resolveAllAsk(op, sides, files)` monta o texto com o que houver, os arquivos como `@caminho` e termina com "não faça commit nem continue o <op>". Os testes de 5.1 conferem, por operação, os nomes e commits acima no texto.
- `mergeReviewAsk`: os dois lados nomeados, e que o agente rode `git diff HEAD` (contra o nosso) e `git diff MERGE_HEAD` (contra o deles) e aponte o que se perdeu, sem commit. O pedido manda o agente ler os diffs, em vez de colar o diff no prompt: um merge grande não cabe e o prompt fica legível.
- As leituras de log e nomes rodam ao apertar (não no render), com `busy`.
- `y` fora das linhas de arquivo: a regra do D1. Com conflitos, resolver tudo; num merge sem conflitos, revisar; em rebase/cherry-pick/revert sem conflitos, nada (`o` continua).

### D8. Mensagem do commit de merge
- `generateMergeMessage`: lê `log --format=%s -30 HEAD..MERGE_HEAD`, `diff --cached --stat` e o nome de quem entra. Se o nome é `feat/<change>`, `specContextOf` com esse branch dá nome e objetivo. Mesmo `SYSTEM` da mensagem de commit, mais uma linha: "É um commit de merge: o resumo diz o que entra.". Passa por `cleanMessage`.
- `m` decide pelo estado: `state.operation === 'merge'` (há `MERGE_HEAD`) gera a de merge, mas com conflitos ainda abertos recusa ("resolva os conflitos antes"); fora de merge, a de hoje. Um `--squash` não cria `MERGE_HEAD` nem operação: as mudanças ficam em stage, e `m`/`c` funcionam como num commit comum.
- Mensagem velha no campo: o `View` ganha `messageOp: '' | 'merge'`. Vira `merge` quando `m` gera a mensagem durante o merge ou quando a pessoa digita no campo (`onInput`) com o merge à espera; volta a `''` quando a operação some. O Enter do campo já commita hoje (`commit(value)`); com o merge à espera e sem conflitos, ele passa a ser o mesmo que `continuar` com aquela mensagem (o `git commit -m` com `MERGE_HEAD` já cria o commit de merge); com conflitos, recusa como `continuar`. `proceed` no merge usa `commit -m <campo>` só com `messageOp === 'merge'` e campo não vazio, e então esvazia o campo; senão, `commit --no-edit`, e o campo fica como estava.
- `--no-commit` entra em `MergeMode` e em `MERGE_CHOICES`: `merge --no-commit --no-ff <branch>`. O `--no-ff` garante que um fast-forward não "termine" sem commit para revisar.

### D9. Revert, amend e cherry-pick
- `revertCommit(git, hash)`: `revert --no-edit <hash>`; conflito passa por `toldConflicts`. Um commit de merge na lista: recusa ("revert de merge não é suportado aqui"), checado por `rev-list --parents -n 1`.
- `amend(git, message?)`: `commit --amend --no-edit` ou `commit --amend -m <msg>`; com mensagem, o campo é esvaziado depois.
- Recusas, todas no primeiro toque e antes de armar: `branch -r --contains HEAD` não vazio ("já enviado"; vale para os remotos conhecidos desde o último fetch, e o README diz isso); operação em andamento; HEAD solto; nada em stage e campo vazio ("nada a emendar").
- O rótulo armado diz o efeito: `emendar com a mensagem do campo? l de novo` ou `emendar mantendo a mensagem? l de novo`.
- `branchOnlyCommits(git, branch)`: `log --format=%h%x09%ar%x09%s -20 HEAD..<branch>`, lido ao escolher `cherry-pick` no menu, e mostrado como sub-lista (`rowMenu = cherry:<branch>`). `cherryPick(git, hash)`: `cherry-pick <hash>`, conflito via `toldConflicts`.

### D10. Tags
- `repo.ts` lê `tag --sort=-creatordate --format=%(refname:short)%09%(creatordate:relative) -n` e guarda as 10 primeiras em `repo.tags`.
- `createTag(git, name)`: `check-ref-format refs/tags/<name>` (inválida), `rev-parse -q --verify refs/tags/<name>` (existe), senão `tag <name>` (leve). `pushTag(git, remote, name)`: `push <remoto> refs/tags/<name>`, com o remoto do D13.
- A seção vem depois de "Últimos commits". Sem tags: só o botão `nova tag`.

Alternativa: tag anotada com mensagem. Adiada: a issue pede criar, listar e enviar; a anotada pede outro campo.

### D11. Histórico e blame
- `fileHistory(git, path)`: `log --follow -n 50 -p --format=…` (hash, data curta, autor, assunto), cortado em 5000 linhas. `fileBlame(git, path)`: `blame --date=short -- <path>`. Sem commits (`log -1 -- path` vazio, ou arquivo `?`): recusa.
- Saída gravada em `modeDir(...)/git/<slug>.history.diff` e `.blame.txt` (slug = caminho com `/` → `__`) e aberta com `openHelix(dir, nome)`. A extensão `.diff` dá cor ao Helix.

### D12. Estado novo
- `Repo`: `tags: TagEntry[]`, `gone: string[]`, `mainBranch: string`.
- `Repo`: também `remotes: string[]` (nomes de `git remote`) e `upstreamRemote: string`.
- `View`: `rowMenu`, `naming` ganha `'upstream' | 'clone' | 'tag'`, `cleanup: boolean` (lista aberta), `cleanupList: { branch, reason }[]`, `mergePreview`, `cherryList`, `cloned: string`, `messageOp`.
- Todos com valor padrão no `EMPTY_VIEW`/`EMPTY_REPO`, e o `shape` de cada átomo sobe um número acima do vigente no momento da implementação (hoje `view-8` e `repo-6`; a change `port-ec-studio-claude-code` pode subir antes), para não ler estado velho com campos faltando.

### D13. Remoto de cada ação
`defaultRemote(repo)`: o remoto do upstream do branch atual (`upstreamRemote`); senão `origin`, se existir; senão o único remoto; senão nenhum, e a ação recusa ("sem remoto definido"). Usado por `enviar` tag e pelo padrão do campo `upstream`. Para separar `<remoto>/<branch>` (branch remota, campo de upstream), vale o maior prefixo que é um nome de `git remote`, o que cobre remotos com `/` no nome.

### D14. Falhas
Toda operação nova devolve o `Ran` ou um resultado com `kind: 'failed'`, e o painel usa o `fail($, what, ran)` existente (primeira linha do stderr ou stdout). Antes de rodar, o armado é desfeito; os campos (`upstream`, `clone`, `tag`) mantêm o texto numa falha. Cada grupo de tarefas tem um teste de falha das suas operações.

## Risks / Trade-offs

- [Ler `[gone]`, tags e o branch principal a cada refresh custa três processos a mais] → entram no `Promise.all` que já existe; são leituras locais rápidas (sem rede).
- [`merge-tree` em repositórios enormes pode demorar] → tempo de 20 s, `busy` no menu, e o menu funciona sem a previsão.
- [`y` na faixa e `y` no arquivo fazem coisas diferentes] → o rótulo do rodapé muda com o contexto ("agente: todos" / "agente: revisar" / "agente"), como já acontece com `d`.
- [`push --delete` é irreversível para quem não tem a branch local] → dois toques, rótulo com remoto e nome, e o toast diz o hash que a branch tinha (lido antes de apagar), para recriar se preciso.
- [Amend reescreve história] → recusa se o commit está em qualquer branch remoto, não só no upstream.
- [Arquivos de histórico e blame acumulam na pasta da sessão] → ficam em `$XDG_RUNTIME_DIR`, que some no logout; cada abertura sobrescreve o mesmo arquivo.
- [A spec modifica requisitos de `git-workflow`, que só existe depois de arquivar `port-ec-studio-claude-code`] → `depends_on` no INTENT; esta change arquiva depois.

## Migration Plan

Sem migração de dados: o `shape` novo dos átomos descarta o estado salvo da versão anterior, que volta ao padrão. Release `minor`. Rollback: `claude plugin update` para a versão anterior.

## Desvios na implementação

Decisões tomadas ao implementar, que este documento não previa ou previa de outro jeito:

- **D12, nome do campo.** O `Repo` já tinha `remotes` com os branches remotos. Os nomes de `git remote` ficaram em `remoteNames`, e o upstream do branch atual em `upstream` e `upstreamRemote`.
- **D3, leitura do `[gone]`.** Uma única leitura (`for-each-ref refs/heads` com `%(upstream:track)`, `%(upstream:short)` e `%(upstream:remotename)`), em `parseTracking`, dá ao mesmo tempo os `[gone]` e o upstream do branch atual, no lugar de um `parseGone` só para o `[gone]`.
- **D3, branch principal.** O HEAD de cada remoto vem de `for-each-ref --format=%(refname)%09%(symref:short) refs/remotes`, no `Promise.all` da leitura, em vez de um `symbolic-ref` por remoto. O nome completo (`refs/remotes/origin/HEAD`) é lido porque o git encurta o `origin/HEAD` para só `origin`.
- **D4, upstream que existe.** Antes do `branch --set-upstream-to`, o painel faz o fetch do branch no remoto: sem a referência remota local, o git recusa acompanhá-lo.
- **D6, git sem `merge-tree --write-tree`.** É reconhecido pelo código de saída do `usage` (129), não pelo texto. O git desta máquina responde em português (`uso:`, `opção desconhecida`).
- **D6, teste no repositório real.** O runner de testes do plugin não deixa um teste abrir processos nem importar `node:child_process`. Por isso, o teste que compara `status --porcelain`, `ls-files -s`, `rev-parse HEAD` e `for-each-ref` antes e depois da previsão é `scripts/check-merge-preview.mts`, que roda no node: `node scripts/check-merge-preview.mts`.
- **D2, menu do arquivo.** O `rowMenu` de um arquivo é a própria chave da linha (`tree:<caminho>` ou `staged:<caminho>`), como o do commit é `log:<hash>`. Assim, `h` volta o cursor à linha de onde o menu saiu.
- **D10, enviar tag.** Um toque só, como o `s` (push), que também escreve fora da máquina com um toque.
- **Ajuda (`0`).** As teclas da aba aparecem com as palavras do mapa (`tabs.ts`), não com o rótulo curto da legenda. Um grupo "Noutras linhas" lista as teclas da aba que valem em outra posição do cursor, como `d` num branch remoto ou `v` num arquivo. É assim que a ajuda descreve `d`, `v`, `y` e `m` estando o cursor em qualquer lugar.
- **Spec.** Os requisitos MODIFIED "Branches" e "Operação interrompida e conflitos" passavam dos 500 caracteres. Foram divididos em "Apagar branch remota" e "Continuar o merge com a mensagem do campo", e o `upstream` foi para o requisito do upstream.
