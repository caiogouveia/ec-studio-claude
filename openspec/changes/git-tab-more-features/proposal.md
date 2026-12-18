# Proposal

## Why

A aba Git cobre o ciclo básico, mas parte do git do dia a dia ainda exige o terminal: apagar a branch remota, limpar branches velhas, clonar, desfazer ou emendar commits, tags, histórico e blame. No merge, o agente só resolve um arquivo por vez, sem o contexto das duas branches, e nada avisa antes que o merge vai conflitar. A issue #1 reúne esses pedidos.

## What Changes

- **Branches:**
  - `d` numa branch remota apaga a branch no remoto (`git push <remoto> --delete <branch>`), com dois toques e o nome no rótulo;
  - "limpar mescladas" lista as branches locais já mescladas no branch principal e as `[gone]`, com o motivo, e apaga uma a uma ou todas, sempre com dois toques e com o rótulo dizendo quais;
  - as branches locais cujo upstream sumiu ganham a marca `[gone]`, lida depois de cada fetch (`t`, que já roda `fetch --all --prune`);
  - a linha do branch atual ganha "upstream", um campo para definir ou trocar o upstream.
- **Clonar:** um botão "clonar", na aba Git e no estado "sem repositório", abre um campo para a URL ou `dono/repo`. O clone vai para uma pasta ao lado do repositório atual (ou dentro da pasta da sessão, sem repositório), via `gh repo clone` quando há `gh` e o alvo é do GitHub, e o painel mostra o caminho.
- **Merge com apoio do agente:**
  - o menu do `v` no branch prevê os conflitos com `git merge-tree --write-tree`, sem tocar na árvore, e lista os arquivos que vão conflitar;
  - o menu ganha `--no-commit`, que para o merge antes do commit para revisar e gerar a mensagem;
  - com uma operação parada em conflitos, `y` fora de uma linha de arquivo (e um botão na faixa) põe no prompt o pedido para o agente resolver todos os conflitos de uma vez, com as duas branches, os commits de cada lado e os arquivos;
  - num merge sem conflitos restantes, o mesmo `y` pede ao agente a revisão do resultado (o diff contra cada lado) antes do `continuar`;
  - durante um merge, `m` gera a mensagem do commit de merge a partir dos commits que entram e da change do OpenSpec, quando houver, e `continuar` usa o campo da mensagem quando ele não está vazio.
- **Commits:**
  - as linhas de "Últimos commits" viram linhas acionáveis: `l` abre um menu com "reverter" (dois toques) e, no commit mais recente, "emendar" (dois toques, recusado se o commit já está num remoto);
  - o menu do `v` no branch ganha "cherry-pick", com os commits do branch que o atual ainda não tem, cada um com dois toques.
- **Tags:** uma seção "Tags" lista as tags mais recentes, cria uma tag leve no HEAD por um campo e envia uma tag ao remoto padrão (o do upstream, senão `origin`, senão o único).
- **Histórico e blame:** `v` numa linha de arquivo da aba Git abre um menu com "histórico" e "blame". Cada um gera um arquivo da sessão e o abre no Helix, como a leitura de issue.
- O mapa de teclas (`hooks/tabs.ts`), o README e o `check-docs` ganham os sentidos novos de `d`, `v`, `y` e `m`. Nenhuma letra nova entra na aba Git.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `git-workflow` (criada pela change `port-ec-studio-claude-code`): requisitos novos para branch remota, limpeza de branches, `[gone]`, upstream, clonar, previsão de conflitos, agente no merge, mensagem de merge, revert, amend, cherry-pick, tags, histórico e blame. Mudam os requisitos "Branches", "Merge e rebase", "Operação interrompida e conflitos" e "Últimos commits".

## Impact

- `mods/ec-studio/hooks/git.ts`: operações novas (push `--delete`, `branch --merged`, `[gone]`, upstream, clone, `merge-tree`, `--no-commit`, cherry-pick, revert, amend, tags, log e blame de arquivo) e o prompt da mensagem de merge.
- `mods/ec-studio/hooks/repo.ts`: lê upstreams `[gone]`, tags e o branch principal.
- `mods/ec-studio/hooks/pane/branches.tsx`, `conflicts.tsx`, `stash.tsx` (commits), `git.tsx`, e uma seção nova de tags.
- `mods/ec-studio/hooks/agent.ts`: os pedidos de "resolver todos" e "revisar o merge".
- `mods/ec-studio/hooks/tabs.ts`, `mods/ec-studio/README.md`, `scripts/check-docs.mts` (se as palavras do mapa mudarem de forma).
- `mods/ec-studio/types/index.d.ts`: estado novo (tags, `[gone]`, campos de clone e upstream, menus de linha).
- Testes em `mods/ec-studio/tests/git.test.ts` e `pane.test.tsx`.
- Dependência opcional: `gh` para clonar do GitHub; git 2.38+ para a previsão.
