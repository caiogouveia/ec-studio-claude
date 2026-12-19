---
change: git-tab-more-features
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-18

Três goldfish (intenção; lacunas e riscos; executabilidade), com a issue #1 como material. 23 perguntas, 18 depois de juntar as repetidas.

- [x] **[bloqueante]** (design D1/D7, spec "Agente resolve todos") O que decide "fora de linha de arquivo" para o `y` novo? Ele colide com o `y` que já envia o arquivo ao agente?
  - Elephant: hoje o `y` só existe nas linhas de arquivo (`tree:`, `staged:`, `c-*:`). O novo só é registrado com uma operação à espera e o cursor fora delas, então nenhuma posição tem os dois. A faixa ganha duas linhas acionáveis. Artefatos: `design.md` (D1, regra exata), spec (cenário "y numa linha de arquivo"), `tasks.md` (1.4, 5.2).
- [x] **[bloqueante]** (D8, spec "Mensagem do commit de merge", tasks 6.2) Como `m` e `continuar` se comportam num `--squash`, que não cria `MERGE_HEAD`? E uma mensagem velha no campo vira mensagem do merge sem aviso?
  - Elephant: squash não é operação; `m` e `c` seguem o commit comum. O campo só vale para o merge quando foi escrito ou gerado com o merge à espera (`messageOp`); senão, `--no-edit` e o campo fica intacto. Artefatos: spec ("Operação interrompida": texto e cenário "Mensagem esquecida no campo"; "Mensagem do commit de merge": squash), `design.md` (D8, D12), `tasks.md` (6.2).
- [x] **[importante]** (INTENT, D9) Cherry-pick "a partir da lista de últimos commits" foi reinterpretado como cherry-pick de outro branch. O dono da issue confirmou?
  - Elephant: perguntado ao usuário, que confirmou: cherry-pick no menu do `v`, revert na lista. Artefato: `INTENT.md` (respostas da revisão, premissa marcada como confirmada).
- [x] **[importante]** (INTENT, spec "Limpar mescladas") As `[gone]` na lista de limpeza são escopo pedido?
  - Elephant: perguntado ao usuário, que confirmou: entram, com o motivo; não mescladas só saem com `-D` explícito. Artefato: `INTENT.md`.
- [x] **[importante]** (spec "Agente resolve todos", D7, tasks 5.1) Como os lados e os commits são obtidos em rebase, cherry-pick e revert, sem `MERGE_HEAD` nem base comum?
  - Elephant: `readSides` lê, por operação, o que o git deixa (`rebase-merge/onto`, `head-name`, `REBASE_HEAD`; `CHERRY_PICK_HEAD`/`REVERT_HEAD`); só o merge leva listas de commits. Artefatos: `design.md` (D7), spec (requisito novo "Lados no pedido de resolver tudo" e cenário "Cherry-pick com conflito"), `tasks.md` (5.1 com o conteúdo esperado).
- [x] **[importante]** (spec "Emendar", D9, tasks 7.3) Semântica do campo no amend, limpeza dele, amend sem nada a mudar, amend em operação ou com HEAD solto, e "já enviado" sem fetch recente.
  - Elephant: o rótulo armado diz se a mensagem muda; o campo é esvaziado quando usado; recusas antes de armar para nada a emendar, operação, HEAD solto e commit em remoto conhecido; o README explica que "já enviado" vale desde o último fetch. Artefatos: spec ("Emendar" e o novo "Recusas do emendar", cenário "Nada a emendar"), `design.md` (D9), `tasks.md` (7.3, 7.5).
- [x] **[importante]** (spec "Limpar mescladas", D3, tasks 2.3) Mecânica dos dois toques na lista, `forçar?`, rótulo do `todas`, lista velha entre os toques.
  - Elephant: linhas `cl:` com `cldel`/`clforce`; `todas` arma com a lista vista, o rótulo diz quantas e quais, e o segundo toque desarma se a lista mudou. Artefatos: spec (requisito novo "Apagar da lista de limpeza", cenários "Limpeza parcial" e "Lista mudou"), `design.md` (D3), `tasks.md` (2.4).
- [x] **[importante]** (D3) A lista fica atual depois de apagar ou de um fetch? E se o principal cair no branch atual?
  - Elephant: a lista é relida a cada leitura do repositório enquanto está aberta; o principal nunca cai no atual: sem `<remoto>/HEAD`, `main` ou `master`, a ação recusa. Artefatos: spec ("Limpar mescladas"), `design.md` (D3), `tasks.md` (2.2, 2.3).
- [x] **[importante]** (D3) `branch --merged` inclui branches recém-criadas, sem commits próprios; `todas` as apagaria.
  - Elephant: ficam de fora as que apontam para o mesmo commit do principal. Artefatos: spec (cenário "Branch recém-criada"), `design.md` (D3).
- [x] **[importante]** (D5, spec "Clonar") Injeção de argumento ou protocolo no alvo (`-…`, `ext::`), nome de destino vazio ou `..`, falha no meio, URL do GitHub sem `gh`.
  - Elephant: lista fechada de formas de alvo, `--` antes do alvo, nome sanitizado; o git apaga a pasta parcial e o painel avisa se sobrar; URL do GitHub sem `gh` vai pelo `git`, coerente com o INTENT. Artefatos: spec (texto e cenário "Alvo recusado"), `design.md` (D5), `tasks.md` (3.1, 3.3).
- [x] **[importante]** (D3/D4/D10) Comportamento sem `origin`, e remotos com `/` no nome.
  - Elephant: `defaultRemote` (upstream, `origin`, único remoto, senão recusa) e separação pelo maior prefixo que é um remoto. Artefatos: spec (requisito novo "Remoto de cada ação", cenários "Repositório sem remoto" e "Remoto com barra no nome"), `design.md` (D13), `tasks.md` (1.2), `INTENT.md` (premissa), `proposal.md`.
- [x] **[importante]** (spec "Prever conflitos", tasks 4.1) O que o teste compara para dizer "sem mudar"? A spec promete mais do que o `merge-tree` entrega (objetos soltos).
  - Elephant: a spec agora diz "árvore, índice, HEAD e refs; objetos soltos permitidos", e o teste compara `status`, `ls-files -s`, `HEAD` e `for-each-ref`. Artefatos: spec, `design.md` (D6), `tasks.md` (4.1).
- [x] **[importante]** (INTENT critérios) "Toda falha mostra a primeira linha" não tem requisito geral nem tarefa por operação.
  - Elephant: requisito novo "Falhas das ações novas", D14, e um teste de falha por grupo na regra de pronto. Artefatos: spec, `design.md` (D14), `tasks.md` (regra, 2.6, 3.3, 8.1).
- [x] **[importante]** (INTENT critérios, tasks) Comportamentos só no design (`todas` parcial, `continuar` com campo vazio) são requisito?
  - Elephant: os que a pessoa vê viraram cenário ("Limpeza parcial", "Mensagem esquecida no campo"); o `--no-ff` dentro do `--no-commit` fica como detalhe do design.
- [x] **[importante]** (spec "Teclas novas", D1) O `l` ganha sentido novo nos commits e fica fora do mapa; falta teste de colisão por contexto.
  - Elephant: o `l` nas linhas de commit é o "aciona a linha" comum, não sentido novo (dito no D1). O teste de colisão por contexto virou tarefa (1.4), estendida por cada grupo, com o cenário "Sem tecla duplicada por contexto". Artefatos: spec, `design.md` (D1), `tasks.md`.
- [x] **[menor]** (D6) A previsão aparece também para rebase e cherry-pick; enquanto roda e no tempo esgotado, o que o menu mostra?
  - Elephant: rótulo `merge de <branch>`, `prevendo…`, `previsão indisponível` com 20 s. Artefatos: spec (cenário "Git sem merge-tree"), `design.md` (D6), `tasks.md` (4.2).
- [x] **[menor]** (D12) Os números de shape `view-9`/`repo-7` dependem da change em andamento.
  - Elephant: agora "um acima do vigente na implementação". Artefatos: `design.md` (D12), `tasks.md` (1.1).
- [x] **[menor]** (D5) Numa worktree, "ao lado do repositório" é ao lado de quê?
  - Elephant: do repositório principal (primeira worktree). Artefatos: spec ("Clonar"), `design.md` (D5), `tasks.md` (3.2).
- [x] **[menor]** (tasks 10.2) A verificação manual apaga uma branch remota: quem garante que não é o `origin` real? E qual o formato do VERIFY.md?
  - Elephant: repositório e remoto `--bare` temporários, nunca o `origin` do projeto; VERIFY.md com uma linha por item (passos, esperado, visto, passou/falhou). Artefato: `tasks.md` (10.2).

## Rodada 2 · 2026-12-18

Um goldfish de verificação: as respostas da rodada 1 estão refletidas nos artefatos. Cinco pontos novos.

- [x] **[importante]** (D3, spec "Apagar da lista de limpeza") O `-d` do git confere o upstream ou o HEAD, não o principal: uma branch mesclada no `main` pode ser recusada quando o atual é outro.
  - Elephant: a lista decide por `merge-base --is-ancestor <branch> <principal>`; contida, apaga com `-D` (nenhum commit se perde); não contida, arma o `forçar`. Artefatos: spec (texto e cenário "Limpeza fora do principal"), `design.md` (D3), `tasks.md` (2.4).
- [x] **[menor]** (D8) `m` com conflitos ainda abertos num merge.
  - Elephant: recusa, pedindo para resolver antes. Artefatos: spec (texto e cenário "m com conflitos abertos"), `design.md` (D8), `tasks.md` (6.2).
- [x] **[menor]** (D8) O que o Enter do campo faz hoje, e como isso convive com `messageOp`?
  - Elephant: o Enter commita hoje; com o merge à espera e sem conflitos, ele commita o merge com aquela mensagem, e `messageOp` vira `merge` ao digitar (`onInput`). Artefatos: `design.md` (D8), `tasks.md` (6.2).
- [x] **[menor]** (D5) `git@github.com:…` e `ssh://git@github.com/…` contam como GitHub?
  - Elephant: sim, qualquer forma com host `github.com` vai pelo `gh`. Artefatos: `design.md` (D5), `tasks.md` (3.1).
- [x] **[menor]** (D3) `d` na linha `origin/HEAD`.
  - Elephant: a linha não existe: `parseAllBranches` já filtra `*/HEAD`; `deleteRemoteBranch` recusa `HEAD` por garantia. Artefato: `design.md` (D3).
