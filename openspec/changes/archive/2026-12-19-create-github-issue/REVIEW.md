---
change: create-github-issue
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-18

Três goldfish (intenção; lacunas e riscos; executabilidade). 22 perguntas, nenhuma bloqueante; 15 depois de juntar as repetidas.

- [x] **[importante]** (spec, D4) Na origem change, o que acontece com a lista, o cursor e a sub-aba depois de criar?
  - Elephant: a sub-aba e a seleção não mudam; a lista é relida em segundo plano, e a change mostra o número quando o INTENT.md for relido. Artefatos: spec (requisito novo "Publicar a issue de uma change"), `design.md` (D4).
- [x] **[importante]** (spec "Número da issue", tasks 3.2) Falha real ao gravar o INTENT.md e saída do `gh` sem número na origem change não têm cenário nem teste; qual aviso aparece e o rascunho é limpo?
  - Elephant: a issue está criada, então o campo é esvaziado; o toast é `issue #<n> criada`, e o que falta à mão fica numa linha fixa na change (`issueTodo`) até a leitura do INTENT.md trazer o número. Artefatos: spec (requisito novo "Número que não pôde ser gravado", cenários "Falha ao gravar" e "Forma não reconhecida"), `design.md` (D4), `tasks.md` (2.1, 3.2).
- [x] **[importante]** (INTENT "diz o que e onde") Na origem change, o rótulo armado não diz que o INTENT.md será alterado.
  - Elephant: o rótulo passa a `… em <repo> e ligar a <change>? a de novo`. Artefatos: spec ("Publicar a issue de uma change"), `design.md` (D3), `tasks.md` (3.1).
- [x] **[importante]** (D2, tasks 3.1) A substituição de rascunho de outra origem só existe no design.
  - Elephant: virou requisito, com cenário; a mesma origem reabre o rascunho como está, e esvaziar e reabrir preenche de novo pelo INTENT.md. Artefatos: spec ("Rascunho de outra origem", "Substituir rascunho"), `design.md` (D2), `tasks.md` (3.1).
- [x] **[importante]** (spec "Nova issue a partir de uma change") Faltam cenários de change sem INTENT.md e de `a` numa change sem `gh` ou com issues desativadas.
  - Elephant: cenários "Change sem INTENT.md" e "Sem gh na change"; a recusa vale em qualquer sub-aba. Artefatos: spec, `tasks.md` (3.1).
- [x] **[importante]** (D6) Como `addIssue` reconhece o campo `issues` com segurança, e o que faz numa forma desconhecida?
  - Elephant: lista fechada de formas reconhecidas (inline com espaços e vírgula final, `[]`, YAML com e sem aspas, sem campo, sem frontmatter, `\r\n`); qualquer outra devolve `undefined`, nada é gravado e vale a linha fixa. Artefatos: `design.md` (D6), spec ("Forma não reconhecida"), `tasks.md` (1.3).
- [x] **[importante]** (D2/D3) Se a seleção mudar durante a criação, qual change recebe o número? O `isCreating` vale para todas as origens?
  - Elephant: a change gravada em `issueDraftFor` ao abrir o campo; `isCreating` vale para todas, em silêncio. Artefatos: spec ("Seleção trocada durante a criação", "a durante a criação"), `design.md` (D3), `tasks.md` (2.3, 3.2).
- [x] **[importante]** (D4) Um tempo esgotado com a issue criada no servidor leva a duplicata no `a a` seguinte.
  - Elephant: numa falha ambígua, o painel procura uma issue aberta da pessoa com o mesmo título dos últimos 10 minutos antes de dizer que falhou. Artefatos: spec (requisito novo "Falha ambígua não duplica", cenário "Tempo esgotado com issue criada"), `design.md` (D4), `tasks.md` (2.2, 2.4).
- [x] **[importante]** (D1/D4) Limites do GitHub, argv, texto começado por `-`, menções que notificam pessoas.
  - Elephant: 256 no título e 65536 no corpo, recusados no Enter; `--title=`/`--body=` impedem texto como opção; menções `@usuário` aparecem no rótulo armado. Artefatos: spec (requisito novo "Limites do texto"), `design.md` (D3, D4), `tasks.md` (2.2, 2.3).
- [x] **[importante]** (tasks 2.2) O teste do cursor na issue nova precisa que a lista seguinte traga a issue criada.
  - Elephant: o mock de `gh issue create` acrescenta a issue à lista do `gh issue list` seguinte. Artefato: `tasks.md` (2.2).
- [x] **[importante]** (spec "Sem permissão", D3) "O próximo `a` reabre o campo com o mesmo texto" vale nas duas origens, e o texto editado de uma change sobrevive?
  - Elephant: sim: a mesma origem sempre reabre o rascunho como está, nunca refaz do INTENT.md sem o campo esvaziado. Artefatos: spec ("Rascunho de outra origem"), `design.md` (D2).
- [x] **[menor]** (spec "Teclas", D7) Texto do `a` no rodapé e na ajuda.
  - Elephant: `nova issue` na sub-aba Issues e `nova issue da change` nas outras (D7); o requisito modificado diz `a` nova issue (o segundo `a` publica). Artefato: spec.
- [x] **[menor]** (tasks) Clique no botão `nova issue` e título cortado em 40 sem teste.
  - Elephant: entram como testes da 2.3. Artefato: `tasks.md`.
- [x] **[menor]** (D4) Filtro ativo pode esconder a issue nova.
  - Elephant: o filtro é limpo antes de pôr o cursor nela; a issue nova é a mais recente e fica no topo da lista. Artefatos: spec ("Publicar a issue nova"), `tasks.md` (2.3).
- [x] **[menor]** (D2, Migration, tasks) Qual número de shape, e a perda do estado salvo é aceita? A `port` precisa estar arquivada antes de começar?
  - Elephant: um acima do vigente na implementação (hoje `view-8`); descartar o estado salvo é o que toda mudança de shape do mod faz. A implementação pode começar já, porque o código da sub-aba existe; só o arquivamento espera. Artefatos: `design.md` (D2), `tasks.md` (seção Ordem).
