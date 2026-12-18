---
change: git-tab-more-features
created: 2026-12-18
depends_on: [port-ec-studio-claude-code]
issues: [1]
---

# Intent: aba Git com o resto do git do dia a dia e merge com apoio do agente

## Pedido original

> Crie uma change para a issue #1 do GitHub (https://github.com/eusener/ec-studio-claude/issues/1): Aba Git: mais recursos (apagar branches, clonar, merge com apoio do agente e outros).
> Grave `issues: [1]` no INTENT.md.

O pedido veio pela ação `n` da sub-aba Issues, com o corpo da issue #1 como material de requisito. Resumo do que a issue pede, em quatro blocos:

- **Branches:** apagar a branch remota (dois toques, nome no rótulo); limpar as branches já mescladas no branch principal (listar antes, confirmar uma a uma ou todas); `fetch --prune` e marcar as locais cujo upstream sumiu (`[gone]`); definir ou trocar o upstream da branch atual.
- **Clonar:** um campo para a URL ou `dono/repo` (via `gh repo clone` quando houver `gh`), numa pasta ao lado do repositório atual, mostrando o caminho ao terminar.
- **Merge com apoio do agente:** prever os conflitos antes do merge sem tocar na árvore (`git merge-tree --write-tree`); "pedir ao agente" para resolver todos os conflitos de uma vez, com as duas branches, os commits de cada lado e os arquivos em conflito; pedir ao agente a revisão do resultado do merge antes do `continuar`; mensagem do commit de merge gerada com IA a partir das changes e dos commits que entram.
- **Outros:** cherry-pick e revert a partir da lista de commits; emendar o último commit (`--amend`), recusando se ele já foi enviado; tags (criar, listar, enviar); histórico e blame do arquivo do cursor.

Critérios de aceite da issue: toda ação destrutiva (apagar remota, limpar branches, amend, revert) pede dois toques e diz o que vai fazer no rótulo; as ações com o agente preenchem o prompt e nunca enviam sozinhas; cada tecla nova entra no mapa (`hooks/tabs.ts`), no README e no `check-docs`, sem colidir com as teclas da aba Git; falhas do git aparecem com a primeira linha da mensagem.

Resposta da entrevista (2026-12-18):

> - Organização: uma change só para a issue inteira (não dividir em três).

Respostas da revisão elephant-goldfish (2026-12-18):

> - Cherry-pick: no menu do `v` do branch, com os commits que o atual ainda não tem; o revert fica na lista de últimos commits.
> - Limpar mescladas: as `[gone]` entram na lista, com o motivo; uma `[gone]` não mesclada só sai com `-D` explícito, uma a uma.

## Problema

A aba Git do ec-studio já cobre o ciclo básico (stage, commit com IA, push, fetch, pull, stash, branches locais, merge, rebase, conflitos arquivo por arquivo, worktrees). Para o resto do trabalho de git do dia a dia (apagar a branch remota, limpar branches velhas, clonar, desfazer um commit, emendar o último, tags, ver quem mudou uma linha) a pessoa ainda sai do painel para o terminal. No merge, a parte difícil, o agente só ajuda um arquivo por vez e sem saber o contexto das duas branches, e ninguém avisa antes que o merge vai conflitar.

## Objetivo

Fazer, sem sair da aba Git, o git do dia a dia que ainda falta, e usar o agente no merge inteiro: prever, resolver de uma vez, revisar e descrever.

## Fora de escopo

- Interactive rebase (reordenar, juntar ou editar commits).
- Gerenciar remotos (adicionar, renomear, remover `origin` e outros).
- Pull requests do GitHub (criar, revisar, mesclar).
- Submódulos e LFS.
- Assinar commits ou tags.
- Apagar tags (local ou remota).
- Mudar o comportamento da aba Git fora do que a issue pede.

## Critérios de sucesso

- Cada item da lista da issue #1 tem um jeito de ser feito pela aba Git, pelo teclado e pelo clique.
- Apagar a branch remota, limpar branches, emendar e reverter pedem dois toques, e o rótulo armado diz o que vai acontecer e em quê.
- Prever conflitos não muda a árvore, o índice nem o HEAD.
- As ações com o agente (resolver todos os conflitos, revisar o merge) põem o pedido no prompt e nunca enviam.
- A mensagem de merge gerada não cita Claude, IA nem coautoria, como a de commit.
- Emendar um commit já enviado é recusado, com o motivo.
- Toda tecla nova ou com sentido novo está em `hooks/tabs.ts`, no README e passa no `check-docs`, sem colidir com as teclas da aba Git.
- Toda falha do git mostra a primeira linha da mensagem.
- Os testes do mod passam, com casos novos para cada ação.

## Premissas e restrições

- Depende da change `port-ec-studio-claude-code`: ela cria a capability `git-workflow` que esta change estende. As duas podem andar juntas, mas esta só arquiva depois daquela.
- Só o `f` está livre entre as letras da aba Git, e a tecla precisa ser dígito, letra minúscula ou pontuação ASCII. As ações novas reaproveitam letras que já têm sentido no contexto do cursor, ou ficam em menus de linha, como o menu do `v` no branch.
- "Cherry-pick a partir da lista de commits": a lista de últimos commits é do branch atual, onde cherry-pick não faz sentido. O cherry-pick vem dos commits de outro branch que o atual ainda não tem, e o revert dos commits do branch atual (confirmado na revisão).
- `fetch --all --prune` já é o que a tecla `t` roda hoje; falta marcar as branches `[gone]`.
- `git merge-tree --write-tree` exige git 2.38 ou mais novo. Num git mais velho, a previsão diz que não está disponível, e o merge segue funcionando.
- Clonar usa o `gh` só quando ele está instalado e o alvo é do GitHub; senão, `git clone`.
- Sem `origin`, as ações que precisam de um remoto usam o do upstream ou o único remoto, e recusam quando não há como escolher (gerenciar remotos continua fora).
