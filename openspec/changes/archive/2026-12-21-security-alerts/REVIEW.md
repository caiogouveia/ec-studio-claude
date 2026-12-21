---
change: security-alerts
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-20

- [x] **[bloqueante]** (design.md D3, spec "Valor do segredo nunca lido") Numa falha do `gh api`, o `--jq` não roda e o corpo do erro sai cru; a spec mandava mostrar "a mensagem do `gh`". O valor do segredo pode vazar por aí?
  - Elephant: o painel lê do stderr só o status HTTP e as palavras-chave da classificação, e descarta o resto, nos três tipos; nenhuma falha mostra a mensagem crua. Artefatos atualizados: `design.md` (D3, D6 item 7), spec (requisito "Valor do segredo nunca lido", cenário "Erro na leitura dos segredos"; "Falha por tipo" sem a mensagem), `tasks.md` 2.2.
- [x] **[bloqueante]** (design.md D8, spec "Pedido") Formato e corte do `<alert-data>`: quais alertas entram acima de 20, o `alerts` lista os 20 ou todos, há limite para mensagem e caminho, e o que fazer com instruções embutidas?
  - Elephant: os 20 primeiros na ordem da lista entram no bloco, com `+n alertas no navegador`; o `alerts` lista todos; cortes por campo (descrição 2000, mensagem 500, caminho 300); escapes e controles removidos; markdown e frases imperativas passam, e a defesa é o rótulo, o bloco neutralizado e um agente que só lê, como no `<issue-data>`. Artefatos atualizados: `design.md` (D8, riscos), spec (requisito "Bloco dos dados dos alertas", cenário "Grupo com mais de 20 alertas"), `tasks.md` 4.2.
- [x] **[bloqueante]** (tasks.md 1.1) A 1.1 depende de ação manual sem saída se um caso não for reproduzível ou um campo da projeção não existir.
  - Elephant: um caso não reproduzível vira fixture sintética a partir da documentação REST, com `-synthetic` no nome; um campo ausente para a implementação e volta ao design. Artefatos atualizados: `design.md` (D2b), `tasks.md` 1.1.
- [x] **[importante]** (spec "Pedido", D3) Os locais do segredo são lidos só no detalhe, mas o pedido do segredo exige os locais.
  - Elephant: o `n` num grupo de secret scanning lê antes os locais de cada alerta (até 5 em paralelo, com `lendo locais…`); sem locais lidos, o alerta vai com `locais: não lidos, veja no navegador`. Artefatos atualizados: `design.md` (D8), spec (cenário "Locais de um segredo no pedido"), `tasks.md` 5.3.
- [x] **[importante]** (spec "Falha por tipo", D6) Classificação frágil: rate limit, SSO, Advanced Security, timeout, e qual regra vence.
  - Elephant: ordem fixa de regras sobre o `(HTTP nnn)` e palavras-chave do stderr, com rate limit e SSO antes de permissão. Artefatos atualizados: `design.md` (D6), spec (requisito reescrito, cenário "Limite de uso"), `tasks.md` 2.2.
- [x] **[importante]** (spec "Resumo no rótulo", D5) `✓` com um tipo em falha dá falsa segurança; `s/ sev` e uma severidade só sem cenário.
  - Elephant: `✓` só com os três tipos lidos e sem alertas; com falha, acrescenta `· ?`, e só falhas mostram `?`. Rótulos das severidades na spec. Artefatos atualizados: spec (requisito e cenários "Um tipo em falha", "Uma severidade só"), `tasks.md` 2.3.
- [x] **[importante]** (spec "Leitura", D7) Falha parcial da paginação, releitura que falha, `r` concorrente, leitura fora do GitHub.
  - Elephant: um tipo que falha em qualquer página falha inteiro e mantém a leitura anterior como desatualizada; `r` durante leitura é ignorado; fora do GitHub, sem `gh` ou sem login, nenhum `gh api`. Artefatos atualizados: `design.md` (D6, D7), spec (cenários "Releitura que falha", "Mais de 1000 alertas"), `tasks.md` 2.4.
- [x] **[importante]** (spec "Vínculo", D10) Changes arquivadas, duas changes no mesmo alerta, grupo coberto em parte, alerta fechado, confirmação para arquivadas.
  - Elephant: a lista de changes ativas e arquivadas já existe para o `issueIndex` e é reusada; duas ativas mostram `2 changes: a, b`; o grupo mostra `n/m`; alerta fechado sai da lista com o vínculo; só change ativa pede dois toques no `n`. Artefatos atualizados: `design.md` (D10), spec (requisitos "Vínculo" e "Confirmação do pedido", cenário "Grupo coberto em parte"), `tasks.md` 3.1 e 5.3.
- [x] **[importante]** (spec "Extensão das skills") Como a extensão sabe que o pedido veio da sub-aba Segurança?
  - Elephant: não precisa saber: a extensão é sempre anexada e diz "quando o pedido traz `<alert-data>`". Artefatos atualizados: `specs/spec-workflow-skills` (requisito novo "Change a partir de alertas", cenário reescrito).
- [x] **[importante]** (spec "Agente", D9, tasks) A regra de não reproduzir segredo é só texto, sem verificação; o valor pode ir para artefatos versionados; o agente sem Bash consegue ver dependências transitivas?
  - Elephant: a regra fica no agente e na extensão do propose; a verificação é a conferência ao vivo da 6.4, que agora cobre os três tipos e procura o valor do segredo de teste no prompt e em `openspec/changes/`. O agente lê os lockfiles com Read/Grep e diz "não determinado" quando não acha o uso. Artefatos atualizados: `design.md` (D9, riscos), `tasks.md` 4.1 e 6.4.
- [x] **[importante]** (tasks 5.2/5.3) Navegação indefinida: estado inicial dos grupos, `h`, cursor ao filtrar.
  - Elephant: grupos fechados ao abrir; `h` no alerta fecha o grupo; o cursor vai à primeira linha visível quando sai do filtro. Artefatos atualizados: `design.md` (D10b), spec (cenários "Grupos fechados ao abrir", "Fechar pelo alerta"; requisito "Filtro por tipo"), `tasks.md` 5.2.
- [x] **[importante]** (spec "Alertas nos provedores") "Os mesmos textos da sub-aba Issues" não estão escritos.
  - Elephant: a spec diz agora a causa e a ação (`gh auth login`) e tem o cenário "Sem login no gh"; o texto exato é o da capability `github-issues`, já implementado. Artefato atualizado: spec.
- [x] **[menor]** (proposal/INTENT) Escopo além do INTENT: Workbench, confirmação de dois toques, corte em 1000.
  - Elephant: são a forma de todas as sub-abas do painel e seguem o padrão do `n` das Issues; registrados como acréscimos de forma no INTENT. Artefato atualizado: `INTENT.md` (premissas).
- [x] **[menor]** (spec "Detalhe", D2) Texto de terceiros com escapes de terminal; URL do `o` num grupo; `dependency.scope` fora da projeção; GitHub Enterprise.
  - Elephant: requisito novo "Texto de terceiros no terminal"; URLs no D10b; o escopo já está no detalhe e a 1.1 confirma a projeção; GHES vale quando o painel já reconhece o host como GitHub. Artefatos atualizados: spec, `design.md` (D10b).
- [x] **[menor]** (tasks 5.1) Clique no rótulo, `[` dando a volta, `gitSubtab` gravado e rodapé sem teste.
  - Elephant: incluídos nos testes da 5.1 e da 5.3. Artefato atualizado: `tasks.md`.
- [x] **[menor]** (design, Migration Plan) "Instalação antiga não recebe o `n`" sem requisito.
  - Elephant: não procede como requisito: painel e agente saem na mesma versão do plugin; o texto foi corrigido. Artefato atualizado: `design.md`.

## Rodada 2 · 2026-12-20

- [x] **[importante]** (design.md D5) D5 dizia `''` com os três tipos em falha e `✓` nos tipos lidos, diferente da spec.
  - Elephant: D5 alinhado à spec: `· ?` com falha, `?` só com falhas, `✓` só com os três lidos e sem alertas, `''` antes da leitura ou fora do GitHub. Artefato atualizado: `design.md` (D5).
- [x] **[importante]** (design.md D2) O `--paginate` não limita páginas; como cortar em 1000 e detectar o excesso; o stdout parcial num erro.
  - Elephant: lê todas as páginas no tempo limite, guarda as 1000 primeiras linhas e marca o corte se vieram mais; saída diferente de 0 descarta o stdout parcial. Artefato atualizado: `design.md` (D2).
- [x] **[importante]** (spec "Detalhe de um segredo") Falha na leitura dos locais no detalhe.
  - Elephant: mesmo tempo limite e classificação; o detalhe mostra `locais não lidos: <causa>` e o resto dos campos. Artefatos atualizados: `design.md` (D3), spec (cenário "Locais que não puderam ser lidos"), `tasks.md` 5.2.
- [x] **[menor]** (INTENT.md `depends_on`) Dependências da change.
  - Elephant: as changes de base estão arquivadas e implementadas; isso agora está escrito no design. Artefato atualizado: `design.md` (Context).
- [x] **[menor]** (proposal) O Workbench não aparecia em What Changes.
  - Elephant: incluído. Artefato atualizado: `proposal.md`.
