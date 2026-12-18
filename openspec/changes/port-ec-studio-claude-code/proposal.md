# Proposal

## Why

No Claude Code, a IDE agêntica está dividida em dois mods (`ec-ide` e `ec-spec`), cada um com painel, atalhos, release e cópia do `ui-kit` próprios. O ec-studio do OpenCode já uniu os dois e ganhou recursos que o Claude Code não tem: stash, branches completas, rebase, ponte branch ↔ change, commit com IA ciente da change, enviar arquivo ou diff ao agente e Workbench. Nenhum dos três liga as changes do OpenSpec às issues abertas no GitHub, então quem planeja cruza à mão o que a issue pede, qual change a resolve e quando fechá-la.

## What Changes

- Novo mod `ec-studio` para o Claude Code (`ec-studio@ec-studio`), no repositório novo `eusener/ec-studio-claude` (pasta `~/Projects/claude-mods/ec-studio-claude`), com o mesmo formato de marketplace, `release.sh`, `update.sh` e `install-keybindings.sh` dos mods atuais.
- Um painel só com 5 abas, na ordem do OpenCode: `1 Arquivos`, `2 Diffs`, `3 Git` (com Worktrees dentro), `4 Specs` (sub-abas Changes, Detalhe, Docs, Deps e a nova Issues) e `5 Projeto`.
- Paridade com o ec-studio do OpenCode:
  - **Git:** stash (guardar, `pop`, lista); branches (nova, trocar local ou remota, renomear, deletar com `-d` e queda para `-D`); merge padrão, `--no-ff`, `--squash` e `--ff-only`; rebase; descartar alteração; últimos commits; worktrees integradas à aba Git.
  - **Specs e IA:** ponte `feat/<change>` na aba Specs; commit com IA ciente da change em execução.
  - **Arquivos e Diffs:** enviar o arquivo ou o diff ao agente (`y`/`@`); preview numerado.
- Workbench: o design investiga o que a API de mods do Claude Code permite (pane largo, zoom, overlay) e escolhe a forma. Se nada servir, preview e diff ficam dentro da coluna, como hoje no ec-ide, e o design registra a adaptação.
- **Nova sub-aba Issues** na aba Specs: lista as issues abertas do repositório que o `gh` associa à pasta e mostra a change ativa vinculada a cada uma. Ações:
  - criar change a partir da issue (põe no prompt o pedido de `openspec-propose`, com o corpo marcado como texto de terceiros; a pessoa revisa e envia);
  - abrir no navegador;
  - comentar, com dois toques;
  - fechar as issues cujas changes foram arquivadas, com dois toques, onde quer que o arquivamento tenha acontecido.

  Sem `gh`, sem login ou fora do GitHub, a sub-aba diz a causa e o que fazer.
- O INTENT.md ganha o campo opcional `issues: [<n>, …]` no frontmatter. A skill de intent preenche esse campo quando a change nasce de uma issue, e o painel o lê para o vínculo.
- As skills `intent` e `review` e o agente `goldfish` passam ao ec-studio: `ec-studio:intent`, `ec-studio:review` e `ec-studio:goldfish`, com a mesma extensão das skills `openspec-*`.
- **BREAKING:** o ec-studio substitui `ec-ide` e `ec-spec`. Os comandos passam a ser `/ec-studio` (abre ou fecha o painel) e `/ec-projeto`. Os atalhos `ctrl+x` são remapeados para um painel só, e as skills mudam de prefixo. Os mods antigos recebem um aviso de obsolescência no README, por commit direto no `main` depois do primeiro release, e o ec-studio documenta a migração: desinstalar, limpar atalhos com `--prune` e trocar as referências `ec-spec:*`.
- O `ui-kit.ts` deixa de ser compartilhado entre repositórios. O `check-ui-kit.sh` sai do fluxo de release.

## Capabilities

### New Capabilities

- `studio-distribution`: nome do plugin, marketplace, repositório, comandos de barra, release e atualização, e a migração de quem tem `ec-ide` e/ou `ec-spec`.
- `studio-pane-layout`: o painel único. Cobre régua, abas numeradas, rodapé de teclas, cores do tema e acentos, painel recolhido, estados vazios e de erro, e o Workbench (ou a adaptação dele).
- `studio-modal-keyboard`: NORMAL/CODE/INSERT, o mapa de teclas comum, os atalhos `ctrl+x` do prompt, as letras de cada aba e as confirmações de dois toques.
- `file-browser`: aba Arquivos. Cobre navegação, filtro, ícones e badges git, preview numerado, abrir no Helix e enviar ao agente.
- `diff-review`: aba Diffs. Cobre a lista com `+N -M`, filtro, diff colorido, Helix e enviar o diff ao agente.
- `git-workflow`: aba Git. Cobre stage, mensagem com IA ciente da change, commit, push/fetch/pull, stash, branches, merge, rebase, descarte, resolução de conflitos e últimos commits.
- `git-worktrees`: listar, criar e remover worktrees dentro da aba Git.
- `openspec-panel`: aba Specs. Cobre as sub-abas Changes, Detalhe e Deps, as ações (executar, revisar, validar, arquivar, reconciliar, nova change) e a ponte `feat/<change>`.
- `change-artifact-files`: sub-aba Docs. Cobre ler e editar os arquivos de planejamento da change, com detecção de conflito no disco, Helix e reconciliação. Vem da capability homônima do ec-spec.
- `github-issues`: sub-aba Issues. Cobre a listagem via `gh`, o vínculo issue ↔ change pelo INTENT.md, as ações (criar change, abrir, comentar, fechar ao arquivar) e os estados sem `gh` ou sem GitHub.
- `spec-workflow-skills`: as skills `ec-studio:intent` e `ec-studio:review`, o agente `ec-studio:goldfish`, a extensão das skills `openspec-*` e o campo `issues` do INTENT.md.
- `project-overview`: aba Projeto e `/ec-projeto`. Cobre identidade, git, linguagens e stack. Vem da capability homônima do ec-ide.

### Modified Capabilities

Nenhuma: o repositório `ec-studio-claude` não tem specs ainda. As specs de `ec-ide` e `ec-spec` (`mod-naming`, `mod-modal-keyboard`, `mod-pane-layout`, `shared-ui-kit`, `change-artifact-files`, `project-overview`) servem de base. Elas não são alteradas nesta change, só congeladas com os mods antigos.

## Impact

- **Repositório novo:** `~/Projects/claude-mods/ec-studio-claude` (git local e `eusener/ec-studio-claude` privado no GitHub), com `mods/ec-studio/` (`.claude-plugin/plugin.json`, `hooks/`, `skills/`, `agents/`, `tests/`, `types/`), `.claude-plugin/marketplace.json` e `scripts/`.
- **Código reaproveitado:**
  - `ec-ide/mods/ec-ide/hooks/*` (git, helix, mode, pane, project, ui-kit, tema Omarchy) e `ec-spec/mods/ec-spec/hooks/register.tsx` (painel OpenSpec), unidos num registro só;
  - a lógica de stash, branches, merge, rebase, ponte de branch e commit IA de `opencode/ec-studio/src/{git,openspec,state}.ts`, adaptada da API do OpenCode para a de mods do Claude Code.
- **Dependências externas:** `git`, `openspec`, `hx`, `herdr` (opcional), Nerd Font, e agora `gh` (opcional, só para a sub-aba Issues).
- **Repositórios `ec-ide` e `ec-spec`:** README com aviso de obsolescência apontando para o ec-studio. Não são apagados nem arquivados nesta change.
- **Máquinas com os mods antigos:** passam pela migração documentada. O `~/.claude/keybindings.json` muda de mapa.
- **Plugin OpenCode `opencode/ec-studio`:** não muda.
