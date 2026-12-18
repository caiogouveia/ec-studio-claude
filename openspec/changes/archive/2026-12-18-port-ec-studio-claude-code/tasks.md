# Tasks

Regra de pronto para toda tarefa com teste: cada `#### Scenario` das specs que a tarefa cobre tem um teste com o nome do cenário. Os testes "adaptados" do ec-ide@`307f2b2` e do ec-spec@`19e2dcb` contam só pelos cenários que cobrem. A lógica "do OpenCode" é a de `opencode/ec-studio/src/git.ts` e `openspec.ts`@`3ad388a`.

## 1. Repositório e esqueleto do plugin

- [x] 1.1 `git init` em `~/Projects/claude-mods/ec-studio-claude` e criar o repositório privado `eusener/ec-studio-claude` com `gh repo create`; verificar com `git remote -v` e `gh repo view`.
- [x] 1.2 Criar `.claude-plugin/marketplace.json` (marketplace `ec-studio`, source `./mods/ec-studio`), `mods/ec-studio/.claude-plugin/plugin.json` (`ec-studio`, `types`), `hooks/hooks.json`, `tsconfig.json`, `types/`, `LICENSE`, `NOTICE` e `.gitignore`, no formato do ec-ide (D1); verificar com `claude plugin validate mods/ec-studio`.
- [x] 1.3 Criar o `register.tsx` mínimo: comandos `/ec-studio`, `/ec-workbench` e `/ec-projeto`; abrir e fechar a doca (`$.ui.open`, 46 colunas) com régua `ec-studio v<versão>`. Verificar com `claude --plugin-dir mods/ec-studio`: o painel abre e fecha, e um teste confere os três comandos registrados e a ausência de `/ec-sidebar` e `/ec-spec`.

- [x] 1.4 Spike do Workbench: num Claude Code real, abrir um pane com `placement: 'full'` por tecla em CODE, por um comando de barra e por um acorde `ctrl+x` com ação emprestada, e ler `$.prompt.read()` com e sem rascunho, e registrar em `openspec/changes/port-ec-studio-claude-code/SPIKE.md` o `e.props.placement` recebido em layout de tela cheia e fora dele. Pronto quando o arquivo diz, para cada gatilho, se o `full` funciona, o que o fallback recebe e se o rascunho é lido. O código do spike é descartado.

## 2. Núcleo: estado, teclado e chrome

- [x] 2.1 Copiar do ec-ide para `hooks/` os módulos `ui-kit.ts`, `icons.ts`, `omarchy-theme.ts`, `make-colors.js`, `paths.ts`, `version.ts`, `helix.ts` e o executor injetável (`run` em `git.ts`), com chaves de estado `ec-studio`; verificar com testes de `version` e do executor.
- [x] 2.2 Portar `mode.ts` e `cursor.ts` para NORMAL/CODE/INSERT, com o arquivo `ec-studio.mode`, e criar `hooks/confirm.ts` (dois toques com expiração de 5 s). Verificar com testes de modal: `esc` sai do CODE, letra em INSERT não age, confirmação cancelada por outra tecla e por tempo.
- [x] 2.3 Definir em `hooks/tabs.ts` o mapa completo de teclas da spec `studio-modal-keyboard`, com `ctrl+x 0`–`6` nas ações do motor do D4, e escrever `keybindings.example.json`. Verificar com `node scripts/check-docs.mts`, que compara o exemplo com o `tabs.ts`, com outro que confere que nenhuma letra de aba colide com as comuns, e conferindo à mão os 7 acordes num Claude Code real. Se um acorde falhar, aplicar o plano B do D4 e anotar no README.
- [x] 2.4 Montar o chrome em `hooks/pane/chrome.tsx`: régua com `CODE`/`INSERT`, ↻ e `[-]`; linha das abas, curta ou longa conforme a largura; linha das sub-abas da aba Specs; rodapé de teclas; ajuda `0`; faixa recolhida `ctrl+x 0 abre`; chip na status line. Verificar com testes de render a 46 e a 80 colunas e com a faixa recolhida reabrindo na mesma aba e cursor.
- [x] 2.5 Abrir a doca sozinha a partir de 144 colunas (respeitando o recolhimento na sessão) e mostrar estados vazios e de erro por aba, sem que uma aba derrube as outras. Verificar com testes de 120 e 144 colunas e um teste com `openspec` ausente em que as outras abas continuam respondendo.
- [x] 2.6 Escrever no README do mod as seções Teclado, Cores e Painel; verificar que cada tecla do `tabs.ts` aparece no README.

## 3. Aba Arquivos

- [x] 3.1 Portar `pane/files.tsx` e `filter.tsx` do ec-ide (ficam em `hooks/pane/`), com navegação limitada à raiz, ícones, badges git (pasta com o pior badge) e filtro `f`. Verificar com testes de navegação, filtro e badge de conflito.
- [x] 3.2 Acrescentar o preview numerado: texto relido a cada atualização, aviso para binário e para arquivos acima de 1 MiB, `l`/`h` na doca. Verificar com testes de texto, PNG e arquivo de 2 MiB.
- [x] 3.3 Implementar `y`/`@` com `$.prompt.fill({ mode: 'insert' })` e volta do foco ao prompt (D10), e `e` no Helix. Verificar com um teste em que o prompt recebe `@src/git.ts` sem submissão e com um teste do Helix fora do herdr.
- [x] 3.4 Documentar a aba Arquivos no README; verificar que o README cita `f`, `e`, `y`/`@` e o preview.

## 4. Aba Diffs

- [x] 4.1 Portar `pane/diff.tsx` (fica em `hooks/pane/`): lista com `+N -M` (incluindo não rastreados), diff colorido e filtro. Verificar com testes de contagem e de cores das linhas.
- [x] 4.2 Implementar `e` no Helix e `y`/`@` com o pedido de revisão no prompt, sem enviar. Verificar com um teste que confere o texto posto no prompt.
- [x] 4.3 Documentar a aba Diffs no README.

## 5. Aba Git e worktrees

- [x] 5.1 Portar o `git.ts` e o `pane/git.tsx` do ec-ide (ficam em `hooks/` e `hooks/pane/`): stage e unstage, `a`/`u`, campo `i`, `c`, `s` com `--set-upstream` quando falta upstream, `t` e `p`. Verificar com os testes de git do ec-ide adaptados e um teste de push sem upstream.
- [x] 5.2 Implementar `commit-message.ts` com `specContext`, escolhido pela ordem branch `feat/<change>` → change em execução (D9). O system prompt proíbe citar Claude, IA e coautoria. Verificar com testes que o pedido inclui o nome e o objetivo da change e que `m` sem stage não chama o modelo.
- [x] 5.3 Portar do OpenCode (`src/git.ts`) o stash (`w` guardar/`pop`, seção com aplicar, `pop` e descartar em dois toques) (operações em `hooks/git.ts`, seção em `hooks/pane/stash.tsx`); verificar com testes de guardar, recuperar e descartar.
- [x] 5.4 Portar do OpenCode (`src/git.ts`) as branches (`n` nova, `b` trocar local ou remota, renomear pela linha do branch atual, `d` deletar com `-d` e queda para `-D`, recusa no branch atual) (operações em `hooks/git.ts`, seção em `hooks/pane/branches.tsx`); verificar com testes de cada ação e do branch não mesclado.
- [x] 5.5 Implementar merge e rebase em `v` (padrão, `--no-ff`, `--squash`, `--ff-only`, rebase), com dois toques; verificar com testes de squash e de conflito levando ao estado interrompido.
- [x] 5.6 Implementar o descarte `x` (dois toques, só fora do stage; apaga o não rastreado). Verificar com um teste em que o stage fica intacto.
- [x] 5.7 Portar `conflicts.tsx` e acrescentar `pular` (só em rebase) e `agente`, que pede ao Claude a resolução com a operação e os dois lados. Verificar com testes da faixa, da recusa de `resolvido` com marcadores e do texto enviado pelo `agente`.
- [x] 5.8 Mostrar os 10 últimos commits, com tempo relativo e marca de não enviado; verificar com um teste de branch um commit à frente.
- [x] 5.9 Levar as worktrees para a seção da aba Git (`hooks/pane/trees.tsx`, `n` nova com o cursor na seção, `z` remover em dois toques com `forçar?` quando suja, recusa na principal e na atual). Verificar com os testes de Trees do ec-ide adaptados.
- [x] 5.10 Documentar a aba Git no README (stage, commit, stash, branches, merge e rebase, conflitos, worktrees); verificar que cada tecla de `git` no `tabs.ts` está documentada.

## 6. Aba Specs

- [x] 6.1 Fatiar o `register.tsx` do ec-spec em `hooks/spec/` (`openspec.ts`, `changes.tsx`, `detail.tsx`, `deps.tsx`, `actions.ts`), com as sub-abas trocadas por `[`/`]` e lembradas na sessão. Verificar com os testes `pane` e `modal` do ec-spec adaptados.
- [x] 6.2 Portar a sub-aba Arquivos do ec-spec como Docs (`spec/docs.tsx`): leitura renderizada, limite de 90 000 caracteres, Helix, edição rápida com detecção de conflito, proteção da navegação e reconciliar. Verificar com `files-pane.test.tsx` e `files.test.tsx` adaptados, incluindo o cenário com `ctrl+x 1` durante a edição.
- [x] 6.3 Ligar as ações `x`, `v` (`ec-studio:review`), `y`, `z`, `s` e `n`, e a atividade ao vivo por `tool.call`. Atualização a cada 8 s só com a aba ou o Workbench visível. Verificar com testes dos textos enviados ao Claude e do dois-toques com dependência pendente.
- [x] 6.4 Portar do OpenCode a ponte `b` → `feat/<change>` (cria a partir do atual, recusa com árvore suja); verificar com testes de criação e de recusa.
- [x] 6.5 Estender o parser de frontmatter do INTENT.md com `issues`: inteiros positivos, avisos para valores inválidos e índice `issue → changes`. Verificar com testes de lista inline, lista YAML, valor inválido e vínculo duplicado.
- [x] 6.6 Documentar a aba Specs e as sub-abas no README.

## 7. Sub-aba Issues

- [x] 7.1 Implementar `issues/gh.ts` sobre o executor injetável (D5): pré-checagem com `gh --version` e `gh repo view --json nameWithOwner,hasIssuesEnabled,url`, mais o mapeamento de saídas para estados; lista com `--limit 101`; `issue view` de vinculadas fora da lista (máximo 10); `comment`; `close --comment` (pula as já fechadas); `--web`. Tudo por argv. Verificar com fixtures de saída do `gh` para cada estado, para fork com `set-default` e para mais de 100.
- [x] 7.2 Implementar o agendamento: primeira abertura, `r`, depois de cada escrita, a cada 60 s só com a sub-aba visível, leitura única e lista anterior à mostra durante a leitura. Verificar com um teste de relógio em que a sub-aba escondida não gera consulta.
- [x] 7.3 Desenhar `issues/pane.tsx`: linhas com número, título cortado, labels e `⇐ change` (ou o aviso de duplicado); estados vazios e de erro. Mostrar as issues nas linhas da sub-aba Changes e no Detalhe, com o estado. Verificar com testes de render dos cenários da spec `github-issues`.
- [x] 7.4 Implementar `n` com `$.prompt.fill`, sem submissão (D7): corpo cortado em 8000 caracteres, delimitador neutralizado, dois toques se já houver vínculo ou rascunho no prompt. Implementar também `o` abrir, `c` comentar (INSERT; Enter volta ao CODE com o texto guardado; `c` publica com trava e mantém o texto se falhar), `f` filtro e `l` ir à change. Verificar com testes do texto posto no prompt (incluindo um corpo com `</issue-data>`), da ausência de submissão, do dois-toques, do comentário cancelado, da falha e do `c` repetido sem duplicar.
- [x] 7.5 Implementar a leitura do `issues` dos INTENT.md em `openspec/changes/archive/*/` e o `x fechar` (dois toques) nas issues cujas changes estão todas arquivadas. Cada issue numa chamada, com comentário; as já fechadas são puladas; as falhas continuam na lista com o erro. Implementar também o aviso de transição na faixa (D8). Verificar com fixtures de `archive/`: arquivada em outra sessão, issue ainda ligada a change ativa, falha parcial, issue já fechada e aviso com a aba Specs escondida.
- [x] 7.6 Documentar a sub-aba Issues no README (requisitos de `gh`, estados, teclas e o vínculo pelo INTENT.md).

## 8. Aba Projeto

- [x] 8.1 Portar `project/collect.ts` e `project/tab.tsx` do ec-ide, com os 3 últimos commits, a barra multicolorida e a stack em chips, e o `/ec-projeto`. Verificar com `project.test.tsx` adaptado, incluindo `/ec-projeto` antes da primeira leitura.
- [x] 8.2 Documentar a aba Projeto e o `/ec-projeto` no README.

## 9. Workbench

- [x] 9.1 Implementar `workbench/workbench.tsx`: segundo pane `ec-studio-wb` com `placement: 'full'` e `closeOnEscape`, aberto por `.`, `ctrl+x 6` e `/ec-workbench`. Mostra a lista à esquerda e o detalhe à direita, com o estado compartilhado da doca (D3). Verificar com testes de render das 5 abas em modo `full`.
- [x] 9.2 Implementar a saída (`q`/`esc`/`.`), com a doca no mesmo lugar; o fallback inline com aviso; e o empilhamento abaixo de 100 colunas. Verificar com testes de `placement: 'inline'` e de 90 colunas.
- [x] 9.3 Documentar o Workbench no README.

## 10. Skills, agente e extensão do fluxo

- [x] 10.1 Copiar `skills/intent`, `skills/review` e `agents/goldfish.md` do ec-spec, renomeando para `ec-studio:*`. A skill intent ganha a seção do campo `issues`, e a review passa o título e o corpo das issues vinculadas aos goldfish. Verificar com um `grep` que não sobra `ec-spec:` no mod.
- [x] 10.2 Portar as extensões `skill.prompt` das quatro skills `openspec-*` para `spec/skill-ext.ts`: o propose grava `issues`, e o archive lembra das issues sem fechá-las. Verificar com testes do texto acrescentado a cada skill.

## 11. Distribuição e migração

- [x] 11.1 Escrever `scripts/release.sh` (validate → test → bump → commit → tag `ec-studio-v*` → push → marketplace e plugin update; só no `main`, para antes do bump se algo falhar) sem `check-ui-kit.sh`. Verificar rodando com um teste quebrado: o script para sem tocar no `plugin.json`.
- [x] 11.2 Escrever `scripts/install-keybindings.sh` (merge, `.bak` com data e hora, aviso de conflito, `--prune` só dos pares exclusivos de `ec-ide` e `ec-spec`, D11). Verificar num `keybindings.json` temporário com e sem conflito, e com um `--prune` avulso que mantém `ctrl+x 0`–`6`.
- [x] 11.3 Escrever `scripts/update.sh` com `--migrate` na ordem do D11 (instalar antes de desinstalar; `--prune` só dos pares idênticos; `.bak` com data e hora). Verificar num `HOME` temporário com um `claude` falso no `PATH`:
  - segunda execução sem mudanças;
  - falha na instalação, que deixa os mods antigos e o `keybindings.json` intactos;
  - atalho antigo personalizado, que é mantido com aviso;
  - dois `.bak` distintos.
- [x] 11.4 Implementar o aviso de convivência pelos arquivos `ec-ide.mode` e `ec-spec.mode` da sessão, uma vez por sessão, citando os acordes e as extensões duplicados. Verificar com um teste do texto do aviso.
- [x] 11.5 Escrever o README da raiz: credencial git (`gh auth login`, `gh auth setup-git`), instalar, atualizar, migrar, rollback e troca das referências `ec-spec:*` por `ec-studio:*`. Verificar que os comandos do README são os mesmos dos scripts.

## 12. Integração

- [x] 12.1 Rodar `claude plugin validate` e `claude plugin test` no mod inteiro, sem falhas.
- [x] 12.2 Numa sessão real com `claude --plugin-dir mods/ec-studio`, no próprio `ec-studio-claude`, com duas issues de teste criadas e fechadas pela pessoa (confirmar antes de criar), percorrer os critérios de sucesso do INTENT.md e registrar o resultado em `openspec/changes/port-ec-studio-claude-code/VERIFY.md`:
  - as 5 abas;
  - o Workbench;
  - criar uma change de uma issue;
  - comentar;
  - arquivar e fechar;
  - a migração fica para a 12.4, porque precisa do marketplace publicado.
- [x] 12.3 Conferir item a item o apêndice de paridade do `design.md` e a tabela de recursos do README do ec-studio do OpenCode contra o mod; anotar no `VERIFY.md` qualquer adaptação (Workbench, teclas `.` e `n` pelo contexto).

- [x] 12.4 Com a confirmação da pessoa, publicar a 0.1.0 com `scripts/release.sh` e instalar por `claude plugin install ec-studio --marketplace eusener/ec-studio-claude` numa máquina ou `HOME` sem os mods antigos, e rodar `scripts/update.sh --migrate` num `HOME` com `ec-ide` e `ec-spec` instalados. Verificar que o painel abre nos dois casos, que só o ec-studio fica instalado depois da migração, e registrar em `VERIFY.md`.
- [x] 12.5 Com a confirmação da pessoa, fazer um commit direto no `main` de `ec-ide` e de `ec-spec`, só com o aviso de obsolescência no topo do README (link `eusener/ec-studio-claude` e `scripts/update.sh --migrate`), e fazer o push. Verificar com `git show --stat` que só o README mudou.
- [x] 12.6 Conferir os estados sem acesso ao GitHub numa sessão real: sem `gh` no `PATH`, com `gh auth logout` simulado por `GH_CONFIG_DIR` vazio, e numa pasta sem remoto. Registrar em `VERIFY.md`.

## Workflow follow-up

- Arquivar a change depois da implementação verificada.
