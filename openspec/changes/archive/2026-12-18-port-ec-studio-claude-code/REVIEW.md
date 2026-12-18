---
change: port-ec-studio-claude-code
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-18

Três goldfish: intenção, lacunas e riscos, executabilidade. 18 perguntas depois de juntar as duplicadas.

- [x] **[bloqueante]** (github-issues, design D8) Como o painel detecta que uma change foi arquivada e onde aparece a pergunta "fechar #12?", se a change arquivada sai da lista? E se a sessão reiniciar ou o arquivamento for em outra máquina?
  - Elephant: a detecção por transição foi trocada pela leitura do frontmatter `issues` dos INTENT.md em `openspec/changes/archive/*/`. Uma issue aberta cujas changes vinculadas estão todas arquivadas mostra `x fechar` na sub-aba Issues, e isso sobrevive a reinícios e a arquivamentos em qualquer lugar. Change renomeada não vai para `archive/`, então não gera oferta. A faixa de avisos sinaliza a transição na sessão. Artefatos atualizados: `specs/github-issues` ("Fechar issues de changes arquivadas", "Aviso de issues prontas para fechar"), `design.md` D8, `tasks.md` 7.5 e `INTENT.md` (critério de sucesso).
- [x] **[bloqueante]** (design D7) O corpo da issue, escrito por terceiros, vira pedido com a autoridade da pessoa. Delimitar não basta. E se o corpo fechar o delimitador?
  - Elephant: decisão da pessoa: o painel põe o pedido no prompt com `$.prompt.fill` e a pessoa revisa e envia. Nada é submetido. Os marcadores `<issue-data`/`</issue-data` do título e do corpo são neutralizados, e um rascunho existente só é substituído com dois toques. Artefatos atualizados: `specs/github-issues` ("Criar change a partir de uma issue", com o cenário do delimitador), `design.md` D7 e riscos, `tasks.md` 7.4, `INTENT.md` (premissa) e `proposal.md`.
- [x] **[bloqueante]** (design D4, tasks 2.3) Não há plano B se faltarem ações do motor para `ctrl+x 0`–`6`.
  - Elephant: as 7 ações saem das 10 que os dois mods já usam com sucesso (`0`–`4` do ec-ide, `5`–`6` do ec-spec). O plano B está escrito: sem `ctrl+x 6`, o Workbench fica com `W` e `/ec-workbench`; abas por `1`–`5` em CODE; só o `ctrl+x 0` é obrigatório. Artefatos atualizados: `design.md` D4 e riscos, e `tasks.md` 2.3 (conferência num Claude Code real).
- [x] **[bloqueante]** (design D3, tasks 9) `placement: 'full'` nunca foi provado. Qual é o critério do fallback, e como fica a regra dos 10 s quando o Workbench abre por comando?
  - Elephant: entrou o spike 1.4, antes da tarefa 9, que registra o `placement` real em `SPIKE.md`. O critério do fallback é `e.props.placement !== 'full'`. Tecla, acorde e comando digitado são ações da pessoa, e o `$.ui.open` roda no mesmo evento. A spec passou a dizer "usa o espaço que recebeu". Artefatos atualizados: `design.md` D3, `tasks.md` 1.4 e `specs/studio-pane-layout`.
- [x] **[bloqueante]** (INTENT critérios, tasks) A instalação pelo marketplace, com o repositório privado, nunca é verificada.
  - Elephant: decisão da pessoa: privado, como os atuais. Entraram a tarefa 12.4 (release 0.1.0 e instalação pelo marketplace num `HOME` sem os mods antigos, com confirmação), o cenário "Repositório privado sem credencial" e o README com `gh auth setup-git`. Artefatos atualizados: `specs/studio-distribution`, `tasks.md` 11.5 e 12.4, e `INTENT.md`.
- [x] **[bloqueante]** (tasks 11.5) Abrir PRs em `ec-ide`/`ec-spec` passa do escopo, e o aviso pode sair antes do mod novo existir.
  - Elephant: decisão da pessoa: commit direto no `main`, só no README, depois do primeiro release e com confirmação na hora. Isso virou a tarefa 12.5, depois da 12.4. Artefatos atualizados: `tasks.md`, `specs/studio-distribution`, `design.md` (Migration Plan), `proposal.md` e `INTENT.md`.
- [x] **[importante]** (INTENT, tasks 12.3) "Paridade total" não tem lista fechada nem versão de referência das bases.
  - Elephant: o apêndice de paridade no `design.md` mapeia cada recurso do OpenCode para a capability e diz se ele já existe ou é novo. As bases ficaram fixadas: ec-ide@`307f2b2`, ec-spec@`19e2dcb`, opencode/ec-studio@`3ad388a`. A tarefa 12.3 confere o apêndice. Artefatos atualizados: `design.md`, `INTENT.md` e `tasks.md`.
- [x] **[importante]** (spec-workflow-skills) O que acontece com quem usa `ec-spec:intent`/`ec-spec:review`?
  - Elephant: não há alias, porque o plugin antigo é removido na migração. O README documenta a troca, e enquanto os dois convivem o aviso cita as extensões duplicadas. Artefatos atualizados: `specs/spec-workflow-skills`, `design.md` D11 e `tasks.md` 11.5.
- [x] **[importante]** (INTENT × github-issues) A premissa "no máximo uma change ativa por issue" contradiz o requisito, que só avisa.
  - Elephant: vale o aviso. Um vínculo duplicado não é bloqueado. A premissa do INTENT foi corrigida, e o requisito virou "Vínculo duplicado é avisado".
- [x] **[importante]** (github-issues "Comentar") Em INSERT o `c` é texto: como o segundo `c` publica? E em caso de falha ou toque duplo?
  - Elephant: Enter sai do campo para o CODE, com o texto guardado e o rótulo `publicar? c de novo`. Novos `c` são ignorados enquanto a publicação roda, e na falha o texto é mantido com o erro. Artefatos atualizados: spec (três cenários), `design.md` D5 e `tasks.md` 7.4.
- [x] **[importante]** (github-issues × studio-modal-keyboard) A tecla `f` é filtro e também fechar issues.
  - Elephant: fechar passou a ser `x`, só na sub-aba Issues e só em issue de change arquivada. O `f` é só filtro. Artefatos atualizados: as duas specs.
- [x] **[importante]** (design D5) Resolução do repositório: fork, `set-default`, SSH com alias, vários remotos. Como detectar issues desativadas?
  - Elephant: o repositório agora vem de `gh repo view --json nameWithOwner,hasIssuesEnabled,url`, que já resolve `set-default`, aliases e `.git`. O mapeamento de saída para estado está no D5 e é testado com fixtures. GitHub Enterprise ficou fora. Artefatos atualizados: spec ("Repositório das issues", "Issues desativadas"), `design.md` D5, `tasks.md` 7.1 e `INTENT.md`.
- [x] **[importante]** (github-issues) Falha parcial ao fechar várias issues, ou issue já fechada por outra pessoa.
  - Elephant: uma chamada por issue, as já fechadas são puladas, e as falhas continuam na lista com o erro. Não há retentativa automática. Artefatos atualizados: spec ("Falha parcial ao fechar"), `design.md` D5 e `tasks.md` 7.5.
- [x] **[importante]** (studio-distribution, D11) Migração que falha no meio, `.bak` sobrescrito, atalhos personalizados no `--prune`.
  - Elephant: a ordem passou a ser instalar antes de desinstalar, e uma falha para sem mexer nos mods antigos nem nos atalhos. O `.bak` leva data e hora, e o `--prune` remove só os pares idênticos aos dos commits de referência. Os testes usam um `claude` falso. Artefatos atualizados: spec (quatro cenários), `design.md` D11 e `tasks.md` 11.3.
- [x] **[importante]** (tasks) "Testes adaptados" não dizem o que cobrem, e as fontes do OpenCode não são citadas.
  - Elephant: entrou uma regra de pronto no topo do `tasks.md`: cada cenário das specs tem um teste com o mesmo nome, e as fontes do OpenCode são citadas com arquivo e commit (5.3 e 5.4).
- [x] **[menor]** (github-issues) `--limit 101` não permite dizer "140+".
  - Elephant: o texto passou a ser "mostrando 100 de mais de 100". Artefatos atualizados: spec e D5.
- [x] **[menor]** (tasks 12.2) Falta o repositório de teste e uma verificação real dos estados sem `gh`.
  - Elephant: a 12.2 usa o próprio `ec-studio-claude`, com duas issues de teste criadas com confirmação. A 12.6 cobre sem `gh`, sem login (`GH_CONFIG_DIR` vazio) e sem remoto.
- [x] **[menor]** (proposal) O Workbench não tem capability própria.
  - Elephant: não procede. O Workbench é uma vista do mesmo painel, sem regras próprias além de layout e entrada e saída, e por isso fica em `studio-pane-layout`. A investigação pedida no INTENT agora tem o spike 1.4 como evidência.

## Rodada 2 · 2026-12-18

Um goldfish de verificação. Ele confirmou as respostas da rodada 1 e trouxe 8 pontos novos de consistência.

- [x] **[importante]** (D11, tasks 11.2/11.3) O `--prune` de "pares idênticos" apagaria os acordes que o ec-studio herda dos mods antigos.
  - Elephant: o `--prune` remove só os pares dos mods antigos que não estão no mapa do ec-studio. A migração junta os pares novos antes de podar, e o aviso de convivência diz que os acordes acionam os dois painéis. Artefatos atualizados: `design.md` D11, `specs/studio-distribution` (cenário "Pares herdados ficam") e `tasks.md` 11.2.
- [x] **[importante]** (tasks 12.2 × 12.4) A migração não pode ser verificada antes de o marketplace existir.
  - Elephant: a verificação da migração saiu da 12.2 e foi para a 12.4, depois do release, num `HOME` com os mods antigos.
- [x] **[importante]** (D7) Como o painel sabe que o prompt tem rascunho?
  - Elephant: com `$.prompt.read()`, que existe na API e devolve o rascunho e o cursor. Ele foi citado no D7 e entrou no spike 1.4.
- [x] **[importante]** (tasks 1.4) O spike não prova a abertura pelo acorde `ctrl+x 6`.
  - Elephant: o spike passou a cobrir os três gatilhos (tecla, comando e acorde emprestado). O D3 cita o spike.
- [x] **[menor]** (github-issues) "gh não instalado" e "falha de rede" não tinham cenário.
  - Elephant: os dois cenários foram acrescentados à spec.
- [x] **[menor]** (D8) Uma issue reaberta de propósito ficaria com `x fechar` para sempre.
  - Elephant: a oferta só aparece se o `updatedAt` da issue não for posterior à data do arquivamento (o prefixo da pasta em `archive/`). Artefatos atualizados: spec (cenário "Issue reaberta depois do arquivamento") e D8.
- [x] **[menor]** (D11 × studio-distribution × 11.4) As extensões duplicadas estavam só no design.
  - Elephant: elas entraram no cenário "ec-spec ainda instalado" e na tarefa 11.4.
- [x] **[menor]** (design, proposal) Versão em aberto, `.bak` do rollback e vírgula dupla.
  - Elephant: a questão da versão saiu (é 0.1.0, como na 12.4), o rollback cita o `.bak` com data e hora, e a vírgula foi corrigida.
