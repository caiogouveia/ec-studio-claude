# Verificação: port-ec-studio-claude-code

## 12.1 · Validação e testes (2026-12-18)

- `tsc -p .`: sem erros.
- `claude plugin validate .`: passou.
- `claude plugin test .`: 131 testes passam, 0 falham, em 10 arquivos.
- `node scripts/check-docs.mts`: o README bate com `tabs.ts` (7 acordes, 37 teclas).
- `scripts/test-scripts.sh`: 13 verificações de `install-keybindings.sh` e `update.sh --migrate` passam.
- `openspec validate port-ec-studio-claude-code --strict`: válida.

## 12.2 · Sessão real

Pendente. Depende de duas issues de teste em `eusener/ec-studio-claude`, criadas só depois de a pessoa confirmar.

## 12.3 · Paridade (2026-12-18)

Os caminhos são relativos a `mods/ec-studio/`. A auditoria achou quatro faltas no README do OpenCode e nenhuma no apêndice do `design.md`. Três foram corrigidas na hora: `e`, `y` e `@` na aba Git, o caminho compacto na aba Projeto e o alias `/ec-wb`. A quarta, Enter e Backspace, virou adaptação, pelos limites do motor descritos na tabela.

### Fonte 1 — Apêndice de paridade (design.md)

| Item | Status | Evidência/nota |
| --- | --- | --- |
| Arquivos: ícones, filtro, badges git, Helix | ok | hooks/icons.ts:51 (FILE_ICONS); hooks/pane/files.tsx:74 (f), :76 (e); hooks/badges.ts; hooks/helix.ts:39; tests/modal.test.tsx:570, :610, :713 |
| Preview numerado | ok | hooks/pane/files.tsx:27-63; hooks/preview.ts; tests/modal.test.tsx:635, :658 |
| Enviar arquivo/diff ao agente (`y`/`@`) | ok | hooks/pane/files.tsx:22-23; hooks/pane/diff.tsx:30-31; hooks/agent.ts (toPrompt, sem enviar); tests/modal.test.tsx:678, :702, :767 |
| Diffs `+N -M`, filtro, diff colorido | ok | hooks/repo.ts:135 (numstat); hooks/pane/diff.tsx:118, :90, :18; tests/modal.test.tsx:750, :767, :826 |
| Stage/unstage, push, fetch, pull | ok | hooks/pane/git.tsx:43-58, :109-137, :157-163; hooks/git.ts:216-228; tests/git.test.ts:194, :209, :224 |
| Commit com IA ciente da change | ok | hooks/git.ts:190-209 + hooks/spec/context.ts:59; tests/commit-message.test.ts:25, :44; tests/modal.test.tsx:810 |
| Descartar alteração | ok | hooks/pane/git.tsx:140-153 (x duas vezes); hooks/git.ts:402; tests/modal.test.tsx:1181 |
| Stash (guardar, pop, lista) | ok | hooks/pane/stash.tsx:56-62 (w), :67-100 (lista: aplicar/pop/descartar); tests/modal.test.tsx:1074 |
| Branches: nova, trocar local/remota, renomear, deletar `-d`/`-D` | adaptado | hooks/pane/branches.tsx:51, :43 (trackBranch), :66, :81; hooks/git.ts:349. Renomear é um botão na linha do branch atual (:200), sem tecla. tests/modal.test.tsx:1099, :1120, :1145 |
| Merge padrão/`--no-ff`/`--squash`/`--ff-only`, rebase | ok | hooks/pane/branches.tsx:22-28, :152 (v); hooks/git.ts:232-245; tests/modal.test.tsx:467, :1158 |
| Conflitos: helix, nosso, deles, ok, continuar, abortar | ok | hooks/pane/conflicts.tsx:132, :139, :146, :163 (resolvido), :180/:215 (o), :192/:218 (z); tests/modal.test.tsx:409, :449, :1220, :1239 |
| Conflitos: agente, pular | ok | hooks/pane/conflicts.tsx:156 (agente), :187 (pular, só rebase); hooks/git.ts:248; tests/modal.test.tsx:1220, :1255 |
| Worktrees (dentro da aba Git) | adaptado | hooks/pane/trees.tsx (seção da aba Git); `n` pelo contexto :47-48 / branches.tsx:134; z duas vezes, com --force para uma suja :53-82; tests/modal.test.tsx:490, :1274, :1289 |
| Últimos commits na aba Git | ok | hooks/pane/stash.tsx:105-131; hooks/repo.ts:140; tests/modal.test.tsx:1205 |
| Specs: Changes, Detalhe, Docs, Deps; chips IPSDT; progresso | ok | hooks/tabs.ts SUBTABS; hooks/spec/changes.tsx:18 (chips), :100 (barra); hooks/spec/detail.tsx:161 (Progress); hooks/spec/deps.tsx:26; tests/spec.test.tsx:339, :359, :380, :401 |
| Executar, revisar, validar, arquivar, nova change, reconciliar | ok | hooks/spec/tab.tsx:142-153, :252-263; hooks/spec/changes.tsx:62 (z); hooks/spec/actions.ts:40-75; tests/spec.test.tsx:416, :439 |
| Edição inline com conflito no disco | ok | hooks/spec/docs.tsx:94-97, :148 (i), sobrescrever/recarregar/cancelar; tests/spec.test.tsx:473, :499 |
| Ponte `feat/<change>` (`b`) | ok | hooks/spec/actions.ts:82-114; hooks/spec/tab.tsx:255; tests/spec.test.tsx:454 |
| Projeto: identidade, git, linguagens, stack, últimos commits | ok | hooks/project/tab.tsx:32-125; hooks/project/collect.ts; tests/modal.test.tsx:997, tests/project.test.tsx:61 |
| Workbench 2 colunas | adaptado | segundo painel `ec-studio-wb` com placement 'full': hooks/workbench/workbench.tsx:54; colunas: hooks/workbench/body.tsx (empilha abaixo de 100 col.; Git e Projeto têm uma coluna só); tests/modal.test.tsx:1311, :1339 |
| Sidebar recolhível, ajuda, atualizar | ok | hooks/pane/chrome.tsx:66 ([-]), :228 (-), :241 (0), :57 (r); hooks/mode.ts:169; tests/modal.test.tsx:553, :879 |
| Teclas `ctrl+x 0`–`6`; `/ec-studio` no lugar de `<leader>i` | adaptado | hooks/tabs.ts:21-55 (ações emprestadas do motor); ../../scripts/install-keybindings.sh; keybindings.example.json; hooks/register.tsx:224; tests/tabs.test.tsx:94, :115 |
| `update.sh --migrate` (no lugar de `install.sh --replace-legacy`/`--project`) | adaptado | ../../scripts/update.sh:22-66; aviso de convivência em hooks/legacy.ts:57; ../../scripts/test-scripts.sh:51; tests/commands.test.tsx:156 |
| Skills intent/review, agente goldfish | ok | skills/intent/SKILL.md, skills/review/SKILL.md, agents/goldfish.md; as extensões das skills openspec estão em hooks/register.tsx:142-164; tests/spec.test.tsx:833 |
| Sub-aba Issues | ok | hooks/issues/pane.tsx:200-211, hooks/issues/gh.ts, hooks/issues/state.ts; tests/spec.test.tsx:574-806 |

### Fonte 2 — README do OpenCode (`opencode/ec-studio/README.md`)

| Item | Status | Evidência/nota |
| --- | --- | --- |
| 5 abas (Arq, Dif, Git, Spc, Prj) | ok | hooks/tabs.ts:22-28 |
| Sidebar HUD de 32 colunas | adaptado | doca de 46 colunas: hooks/mode.ts:143 |
| Arquivos: ícones Nerd Font, `f`, badges, `e`, `y`/`@`, preview numerado ao vivo no Workbench | ok | ver fonte 1; Workbench segue o cursor: hooks/workbench/workbench.tsx:23-45 |
| Diffs: `+N -M`, `f`, diff colorido ao vivo no Workbench, `y`/`@` revisão | ok | hooks/pane/diff.tsx; hooks/workbench/body.tsx (diff), workbench.tsx:31 |
| Git: `a` `u` `i` `m` `c` `s` `t` `p` | ok | hooks/pane/git.tsx:157-164 |
| Git: descartar `x` x2 | ok | hooks/pane/git.tsx:152 |
| Git: stash `w` / pop / lista | ok | hooks/pane/stash.tsx:59-61 |
| Git: branches `n` nova, `b` trocar local/remota | adaptado | `n` cria worktree quando o cursor está na seção Worktrees: hooks/pane/branches.tsx:134-135, trees.tsx:47; `b`: branches.tsx:140-144 |
| Git: renomear branch | adaptado | botão na linha do branch atual, sem tecla: branches.tsx:200 |
| Git: `v` merge padrão/--no-ff/--squash/--ff-only/rebase | ok | branches.tsx:152; cada escolha pede dois toques (`l`, `l`) |
| Git: `d` deletar (`-d`, recaindo em `-D`) | ok | branches.tsx:149; git.ts:349 |
| Git: `z` x2 deletar branch | adaptado | apagar é só pelo `d`; o `z` aborta a operação ou remove uma worktree |
| Git: conflitos helix/nosso/deles/ok/agente/continuar/pular/abortar | ok | conflicts.tsx:132-192; `o` :215, `z` :218. Os outros são botões da linha (`l`) |
| Git: `e` Helix e `y`/`@` agente na aba Git | ok (corrigido) | hooks/pane/git.tsx: arquivo do cursor (`tree:`, `staged:`, conflito); `y` pede revisão do diff, ou a resolução num conflito; tests/modal.test.tsx (Git: e … y …) |
| Git: Worktrees integradas, `z` x2 remove | ok | hooks/pane/trees.tsx:89 |
| Git: últimos commits | ok | hooks/pane/stash.tsx:105 |
| Specs: sub-abas Changes/Detalhe/Docs/Deps com `[`/`]` | ok | hooks/pane/cursor.ts:114-115 (+ Issues) |
| Specs: chips IPSDT, barra de progresso | ok | spec/changes.tsx:18, :100 |
| Specs: `x` executar, `v` revisar, `y` validar, `z` x2 arquivar | ok | spec/tab.tsx:252-254; spec/changes.tsx:62 |
| Specs: edição com conflito no disco (`i`), `s` reconciliar | ok | spec/docs.tsx:94, :148; spec/tab.tsx:263 |
| Specs: `b` ponte feat/<change>, `n` nova change, `f` filtro, `e` Helix | ok | spec/tab.tsx:255, :257; spec/changes.tsx:66; spec/docs.tsx:146 (`e` só em Docs) |
| Projeto: identidade, remoto, saúde git, barra de linguagens, chips de stack, últimos commits | ok | hooks/project/tab.tsx:32-125 |
| Projeto: caminho compacto | ok (corrigido) | `compactRoot` em hooks/project/tab.tsx (`$HOME` → `~`, corte pelo início); tests/project.test.tsx |
| Workbench 2 colunas (Git Studio & Worktrees em 2 colunas) | adaptado | segundo painel 'full'; Git fica em uma coluna: workbench/body.tsx (sidesOf termina em `gitTab`) |
| `<leader>0` modo CODE | adaptado | `ctrl+x 0`: hooks/tabs.ts ENTER_CHORD; chrome.tsx (botão brand) |
| `<leader>w` / `/ec-workbench` | adaptado | `ctrl+x 6` + `/ec-workbench`: register.tsx:97, :222; tabs.ts WORKBENCH_CHORD |
| alias `/ec-wb` | ok (corrigido) | hooks/register.tsx; tests/commands.test.tsx |
| `<leader>i` / `/ec-studio` abre e recolhe | adaptado | só `/ec-studio`: register.tsx:224-236; tests/commands.test.tsx:93 |
| `<leader>1`–`5` | adaptado | `ctrl+x 1`–`5`: tabs.ts:22-28; register.tsx:279-283 |
| `/ec-projeto` | ok | register.tsx:215-220; tests/modal.test.tsx:1038 |
| Navegação `j`/`k`/`l`/`h`/`g` | ok | hooks/pane/cursor.ts:109-113 |
| `Enter` aciona / `Backspace` volta | adaptado | Enter: em CODE o foco do motor acompanha o cursor (`moveTo` em hooks/pane/cursor.ts), e o Enter aperta o botão em foco, igual a `l`; o kit de testes não implementa `$.ui.focus`, então fica para a verificação manual. Backspace: o motor só aceita dígito, letra minúscula ou pontuação como hotkey, e tecla bruta só chega a um `Client`; fica só `h` |
| `1`–`5` abas, `[`/`]` sub-abas | ok | chrome.tsx (hotkey dos botões de aba); cursor.ts:114-115 |
| `Tab`/`Shift+W` alterna doca ↔ Workbench | adaptado | `.`: cursor.ts:116 |
| `q`/`Esc` fecha o Workbench (ou sai do CODE) | ok | cursor.ts:117; workbench.tsx:54 (closeOnEscape), :81-90; esc sai do CODE pelo motor (mode.ts:71) |
| `r` / `0` / `-` | ok | chrome.tsx:57, :241, :228 |
| Instalação: symlink global, `--replace-legacy`, `--project`, opencode.jsonc, cli.json | adaptado | `claude plugin install` (o escopo dá a instalação por projeto) + ../../scripts/update.sh `--migrate` + install-keybindings.sh |
| Requisitos opcionais (hx, openspec ausentes) | ok | helix.ts:18-30; tests/modal.test.tsx:736; tests/spec.test.tsx:305 |

### Adaptações

- **Workbench.** É um segundo painel, `ec-studio-wb`, com `placement: 'full'`.
  - Abre por `.`, `ctrl+x 6`, `/ec-workbench` ou `/ec-wb`, e fecha por `q`, `esc` ou `.`.
  - Abaixo de 100 colunas, as colunas ficam uma sobre a outra.
  - Git e Projeto ficam em uma coluna.
  - Sem tela cheia, ele usa o espaço que recebeu e mostra um aviso.
- **Teclas e comandos.**
  - `.` substitui `Tab`/`Shift+W`.
  - Os acordes `ctrl+x 0` a `6` substituem `<leader>`.
  - `/ec-studio` substitui `<leader>i`.
- **Teclas novas.** O motor recusa hotkey maiúscula, por isso:
  - `n` no Git cria uma worktree com o cursor na seção Worktrees; fora dela, cria um branch.
  - Renomear branch é um botão na linha do branch atual.
  - Apagar branch é só pelo `d`; o `z` aborta uma operação ou remove uma worktree.
- **Enter e Backspace.** O Enter vale pelo foco que acompanha o cursor. Backspace não existe como atalho (ver a tabela).
- **Tamanho da doca.** A doca tem 46 colunas, e não 32.
- **Instalação.** Usa `claude plugin install` com `scripts/update.sh --migrate`. Quando o ec-ide e o ec-spec convivem com ele, aparece um aviso (`hooks/legacy.ts`).
- **Além do OpenCode.** A sub-aba Issues e o aviso de issues prontas para fechar, acima do prompt.

## Verificações manuais pendentes

- A tecla `.` em CODE não abre o Workbench em tela cheia (1.4, `SPIKE.md`): tem de ser corrigida antes de arquivar.
- A volta do foco ao prompt depois de `y` ou `@`.
- Enter acionando a linha do cursor em CODE.

## 12.4 · Release 0.1.0 (2026-12-18)

- **Publicação.** O commit `6c1d71b` foi para o `main` de `eusener/ec-studio-claude` (privado), com a tag `ec-studio-v0.1.0`. A tag foi criada à mão, porque o `release.sh` sempre sobe a versão e o `plugin.json` já estava em 0.1.0.
- **Instalação limpa**, num `HOME` temporário sem os mods antigos: `claude plugin marketplace add eusener/ec-studio-claude` e `claude plugin install ec-studio@ec-studio` deixam instalado o `ec-studio@ec-studio` 0.1.0.
  - O repositório privado só clonou com a credencial do `gh` no git config (`gh auth setup-git`), como diz o README da raiz.
- **Migração**, num `HOME` temporário com o `ec-ide@ec-ide` e o `ec-spec@ec-spec` instalados e os atalhos antigos:
  - `scripts/update.sh --migrate` deixa só o `ec-studio@ec-studio` 0.1.0 e o marketplace `ec-studio`.
  - Os atalhos ficam de `ctrl+x 0` a `6`; o `7`, o `8` e o `9` foram podados, com um `.bak`.
  - Rodar de novo não mudou nada e não criou outro `.bak`.
- **Sessão real.** Na sessão da pessoa, depois do `/reload-plugins`, abriram o painel (`/ec-studio`: "Painel do ec-studio aberto.") e o Workbench (`/ec-wb`: "Workbench aberto."). As skills e o agente passaram a ser `ec-studio:intent`, `ec-studio:review` e `ec-studio:goldfish`, e o `ec-spec:goldfish` saiu.

## 12.5 · Aviso nos mods antigos (2026-12-18)

- **ec-ide**: commit `dbe1e01`, com push no `main`.
- **ec-spec**: commit `993790b`, com push no `main`.
- Nos dois, `git show --stat` mostra só `README.md`, com 2 linhas a mais: o aviso de obsolescência no topo, com o link para `eusener/ec-studio-claude` e o `scripts/update.sh --migrate`.

## 12.2 · Sessão real (2026-12-18)

A pessoa conduziu esta verificação na sessão dela e respondeu "já verifiquei, está ok". Ela percorreu as 5 abas, o Workbench, criar uma change de uma issue, comentar, arquivar e fechar. Os passos não foram registrados um a um aqui.

## 1.4 e 2.3 · Workbench e acordes (2026-12-18)

Numa sessão real do Claude Code 2.1.352, num tmux de 200 × 50, com as teclas mandadas por `tmux send-keys` e a tela lida por `capture-pane`.

- **2.3, os 7 acordes.** Com o prompt vazio:
  - `ctrl+x 1` a `5` abrem Arquivos, Diffs, Git, Specs e Projeto, já em CODE;
  - `ctrl+x 0` entra em CODE a partir do NORMAL;
  - `ctrl+x 6` abre e fecha o Workbench em tela cheia.

  Passou, sem plano B. Com rascunho no prompt, os acordes trocam a aba, mas não entram em CODE: o motor não tira o foco de um prompt com texto.
- **1.4, o Workbench.** Detalhes em `SPIKE.md`.
  - `ctrl+x 6` e `/ec-wb` abrem em tela cheia, e `q` fecha.
  - **Falhou:** a tecla `.` em CODE deixa o Workbench numa aba escondida da doca, sem desenhar. O cenário "Abrir o Workbench na aba Diffs", da spec `studio-pane-layout`, não passa na sessão real.

## 12.6 · Sem acesso ao GitHub (2026-12-18)

Sessões reais no tmux, na sub-aba Specs → Issues:

| Caso | Como | O que a sub-aba mostrou | Passou |
|---|---|---|---|
| Sem `gh` no `PATH` | `/usr/bin` trocado no `PATH` por uma pasta de atalhos sem o `gh` | "`gh` não encontrado" e "instale o GitHub CLI (https://cli.github.com) e tecle r" | sim |
| Sem login | `GH_CONFIG_DIR` apontando para uma pasta vazia | "gh sem login" e "rode `gh auth login` e tecle r" | sim |
| Sem remoto | um repositório git novo, sem `origin`, em `$TMPDIR` | "só repositórios do `github.com` são suportados" e "esta pasta não tem remoto no GitHub" | sim |

Nos três casos, as outras sub-abas e abas continuaram funcionando.
