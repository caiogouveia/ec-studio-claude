## Context

- **Sub-aba Issues** (`hooks/issues/pane.tsx`): o estado vem do átomo `issues` (`hooks/issues/state.ts`). A nova issue usa o campo de `hooks/issues/draft.tsx`, com uma origem (`issueDraftFor`): `repo` ou o nome de uma change. O fluxo é `a` abre, Enter guarda e arma, `a` publica, e `createIssue` (`hooks/issues/gh.ts:285`) trata a falha ambígua. Os botões da sub-aba são `Button` clicáveis (por exemplo, o `nova issue` no fim da lista), cada um com a sua tecla.
- **Manual** (`hooks/project/manual.ts`): o átomo `manual` (`ManualState`) guarda `result: ManualRead | null`.
  - `kind: 'ok'` traz o `painel --json`.
  - `kind: 'none'` vem do código de saída 2 do `manual.py`, que é "sem manual".
  - Também há `failed` e `no-python`.
  - Ele é lido no primeiro olhar da sub-aba Manual (`ensureManual`) e relido no fim do turno só enquanto ela aparece (`tickManual`).
  - O JSON traz `raiz` e, por módulo, `num`, `titulo`, `arquivo` e `problemas: {Crítica|Alta|Média|Baixa: [{txt, evid}]}`, com segredos já trocados por `[segredo omitido]`.
- **Raízes:** o `manual.py` acha o manual pela raiz do git (`projectRoot`), e as issues usam `spec.root || ctx.state.root`.
- **Teclas:** são por aba (`TAB_KEYS.issues` em `hooks/tabs.ts`), e um teste exige que toda tecla desenhada esteja no mapa. `m` está livre na sub-aba Issues. `o`, `f` e `a` já estão no mapa dela, e `h`, `j`, `k` e `r` são comuns.
- **Confirmação:** `confirmed($, chosen, key)` (`hooks/confirm.ts`) arma por chave, desarma com outra tecla e expira em 5 s.
- **Formato persistido:** o átomo `view` tem `shape: 'view-11'` (`hooks/repo.ts:91`). Subir o shape descarta o estado salvo no formato velho e volta aos padrões, como nas changes anteriores.

## Goals / Non-Goals

**Goals:**
- Reaproveitar o campo, o fluxo de dois toques e a criação da nova issue, sem um segundo caminho de publicação.
- Não precisar de nada novo no `manual.py` nem no manual.

**Non-Goals:**
- Workbench com coluna de detalhe própria para o problema. A lista aparece no Workbench como a sub-aba aparece hoje, com o detalhe sob o cursor.
- Sincronizar issue e problema depois de criada: não há edição, fechamento nem comentário automático.
- Avisar se o repositório é público. O rótulo armado já diz em qual repositório a issue sai, a pessoa revisa o texto no campo, e os segredos já vêm omitidos do manual.

## Decisions

### D1. Vista dentro da sub-aba Issues, não sub-aba nova
Dois campos novos da vista:
- `issuesView: 'issues' | 'manual'`, com padrão `'issues'`;
- `problemCursor: string`, a identidade do problema no cursor, com padrão `''`.

`m` alterna entre as duas vistas e `h` volta. Trocar de sub-aba (`[`, `]`, clique) põe `issuesView` em `'issues'`. O `shape` do `view` vai a `view-12`.

**Alternativa descartada:** uma sexta sub-aba da aba Specs. O pedido fala em botão na interface de issue, e a vista depende do repositório que a sub-aba Issues já lê.

### D2. Quando o botão aparece
Uma função pura `manualProblemsAvailable(manual, issues, repoRoot)` devolve o total de problemas, ou `0` para "não aparece". O total vem de `contagem`, somada.

O botão aparece quando todas estas condições valem:
- `manual.result?.kind === 'ok'`;
- `result.data.raiz` e `ctx.state.root` (a raiz git do repositório que a sub-aba mostra) iguais depois de resolvidos por `$.fs.stat(..., { resolve: true }).realPath`, como o `openPage` já faz. A sub-aba resolve os dois e passa os caminhos resolvidos à função pura, e uma falha de resolução conta como diferente;
- o total é maior que zero;
- `issues.repo !== ''`;
- `issues.failure` é `''` ou `'failed'` (as mesmas condições do botão `nova issue`).

A raiz do manual diferente da raiz do repositório esconde o botão. Isso evita ligar problemas de um manual a issues de outro repositório.

Ao abrir a sub-aba Issues, o painel chama `ensureManual`, que só lê se ainda não leu na sessão. Abrir a lista de problemas (`m` ou botão) e o `r` nela releem o manual (`refreshManual`) e as ligações, para a lista não ficar velha depois de uma atualização do manual. O releitor periódico do manual não muda.

### D3. Identidade e marca
Uma função pura `problemsOf(panel)` monta a lista plana `ManualProblemRow`, com `{id, modulo, titulo, arquivo, urgencia, txt, evid}`. Ela traz junto o título e o arquivo do módulo.

A identidade é `<módulo>:<h>`:
- `h` são 12 hexadecimais de um FNV-1a de 64 bits, em TypeScript puro com `BigInt`, sobre os bytes UTF-8 do texto normalizado;
- a normalização é NFC, com cada sequência de `\s` trocada por um espaço e sem espaços nas pontas;
- o mesmo texto normalizado que se repete no mesmo módulo recebe `\n#<ordem>` antes do hash, a partir da segunda ocorrência, na ordem do JSON.

O mod não usa nenhuma biblioteca de hash hoje (nenhum `crypto` em `hooks/`). Aqui não é preciso segurança, só estabilidade e colisão improvável entre poucas centenas de problemas.

A marca é a linha `<!-- ec-studio:manual-problema 03:1a2b3c4d5e6f -->`, montada só a partir da identidade validada. `idsInBody` aceita só `ec-studio:manual-problema (\d{2,}):([0-9a-f]{12})` dentro de `<!-- … -->`.

**Alternativas descartadas:**
- O texto inteiro na marca: polui o corpo, e um `-->` no texto quebraria o comentário.
- O título da issue: a pessoa pode editá-lo.

### D4. Leitura das issues ligadas
A leitura é `gh issue list -R <repo> --label manual-tecnico --state all --limit 501 --json number,state,body`, com limite de 30 s.

Os resultados ficam num átomo próprio, `manualIssues`, com `isRead`, `isLoading`, `error`, `isPartial` e `byId: {id: {number, state}}`.
- Vir 501 issues dá `isPartial`.
- Com mais de uma issue para o mesmo id, vale a aberta de menor número e, sem aberta, a fechada de maior número.
- Roda uma leitura por vez, e um pedido durante uma leitura se junta a ela.
- Uma releitura que falha mantém o `byId` anterior e grava `error`.

A leitura roda ao abrir a vista, depois de publicar e com `r`, nunca no releitor de 60 s.

O `isPartial` bloqueia a criação. A saída para a pessoa é a nova issue comum (`a` na lista de issues), sem conferência. Mais de 500 issues com o rótulo é improvável, e o aviso diz isso.

**Alternativa descartada:** `--search` com a marca, porque a busca do GitHub não indexa comentário HTML de forma confiável e tem atraso.

### D5. Rascunho com origem `manual:<id>`
O campo da nova issue ganha a origem `manual:<id>`. O texto inicial vem de uma função pura, `problemDraft(row: ManualProblemRow)`, neste formato exato:

````
<txt com \s+ trocado por um espaço; acima de 256 caracteres, os 255 primeiros mais `…`>

**Urgência:** <urgencia>
**Módulo:** <modulo> · <titulo>
**Manual:** `manual_tecnico/modulos/<arquivo>`

**Problema:**

```text
<txt>
```

**Evidência:**

```text
<evid>
```
````

Os blocos `text` impedem menções, referências e HTML de serem interpretados. A cerca usa uma crase a mais que a maior sequência de crases do conteúdo, e no mínimo três.

Os limites de hoje são 256 no título e 65536 no corpo. O limite do corpo passa a ser 65536 menos o tamanho de `\n\n<marca>` (D6) quando a origem é `manual:*`.

### D6. Publicação
A publicação de origem `manual:<id>`:
1. **Conferir as ligações de novo:** relê `manualIssues`. Se o id agora tem issue, não cria, avisa `já tem #<n>` e mantém o texto no campo. Se a leitura falha ou vem parcial, não cria e mostra o aviso do requisito.
2. **Rótulo:** se a sessão ainda não confirmou o rótulo neste repositório, roda `gh label list -R <repo> --search manual-tecnico --json name --limit 100` e compara os nomes sem distinguir maiúsculas.
   - Se o rótulo falta, roda `gh label create manual-tecnico -R <repo> --color 5319E7 --description "Problema do manual técnico"`, sem `--force`.
   - Se o create falha, lista de novo uma vez, o que cobre a corrida e o "já existe". Continuando ausente, encerra com a primeira linha do erro do create, sem criar a issue.
   - Confirmado o rótulo, a sessão guarda o repositório num conjunto em memória.
3. **Criar:** chama `createIssue` com o corpo do campo mais `\n\n<marca>` e `labels: ['manual-tecnico']`. `createIssue` passa a aceitar `labels?: string[]`, que vira `--label`; a busca da falha ambígua não muda.
4. **Em sucesso:** esvazia o campo e chama `linkManualIssue(id, number)` para ligar na hora. Depois relê as issues e `manualIssues` e avisa `issue #<n> criada`; se a releitura falhar, a ligação feita na hora continua. O cursor fica no problema. O número vem do `gh` ou da busca da falha ambígua. Com o número 0 (o `gh` criou sem dizer o número), a ligação vem só da releitura.
5. **Em falha:** o repositório sai do conjunto do passo 2, para a próxima publicação conferir o rótulo de novo (ele pode ter sido apagado). O texto fica no campo. Um rótulo criado no passo 2 fica no repositório mesmo que a issue falhe, o que é aceito.

### D7. Confirmação de duplicada
No `a` da lista, a ordem é: primeiro o bloqueio da leitura das ligações (lendo, falhou ou parcial, mesmo com um `byId` antigo na tela), depois a confirmação de duplicada, depois o `substituir rascunho?`.

O primeiro `a` num problema ligado chama `confirmed($, chosen, 'manual-dup:<id>')`. Como a chave leva o id, mover o cursor ou outra tecla desarma, e o `a` noutro problema arma só a dele.

O segundo `a` abre o campo. Se houver rascunho de outra origem, ainda passa pelo `substituir rascunho?`. Uma ligação que chega entre os toques não muda nada: o passo 1 do D6 confere de novo antes de criar.

### D8. Ordem, filtro e transições
A lista é plana, sem cabeçalhos por urgência. A ordem é Crítica, Alta, Média, Baixa, depois o número do módulo e depois a ordem do JSON.

Cada linha mostra a urgência (com a cor de `sev`), o número do módulo e o texto cortado na largura. Sob a linha do cursor aparecem a evidência, o título do módulo e `#n aberta|fechada`. A linha é um `Button` que põe o cursor nela.

O filtro reaproveita `filterOf`, com `matchesProblem(row, typed)` comparando em minúsculas.

Na releitura:
- se o `problemCursor` não existe mais, vai para o primeiro problema;
- se `manualProblemsAvailable` dá 0 com a vista aberta, ela mostra `o manual não está disponível`, e `h`/`m` voltam.

### D9. `o` abre a página do módulo
O `o` na lista chama `openPage($, raiz, 'modulos', arquivo)`, que já valida o nome e o caminho real.

### D10. Teclas no mapa
`TAB_KEYS.issues` ganha `{ key: 'm', words: 'problemas do manual' }`. As demais teclas da vista (`a`, `o`, `f`, `h`, `r`, `j`, `k`) já estão no mapa da sub-aba ou nas comuns. As palavras do rodapé na vista mudam (`a` "nova issue do problema"), mas a tecla é a mesma.

## Risks / Trade-offs

- **[Texto do problema muda numa atualização do manual]** → A identidade muda e o problema aparece sem issue, enquanto a issue antiga continua no GitHub. A confirmação não pega esse caso. Aceito e registrado; a pessoa vê a issue antiga pela lista de issues ou pelo rótulo.
- **[Texto repetido no mesmo módulo e o primeiro é corrigido]** → O segundo passa a ter a ordem do primeiro e herda a issue dele. Aceito: textos idênticos no mesmo módulo são raros, e a issue ainda trata do mesmo texto.
- **[A pessoa apaga ou altera a marca no GitHub]** → O problema perde a ligação. A marca fica fora do campo para diminuir esse risco.
- **[Leitura de até 501 corpos de issue]** → Um `gh` mais lento. Ele tem limite de 30 s e roda só ao abrir a vista, antes de publicar e no `r`.
- **[Rótulo criado no repositório da pessoa]** → Isso é uma escrita além da issue. Ela acontece só na publicação que a pessoa confirmou, e nunca com `--force`.
- **[Repositório público]** → O texto e a evidência do manual ficam públicos. A pessoa vê o repositório no rótulo armado e revisa o texto antes; os segredos já vêm omitidos.

## Migration Plan

Não há migração de dados. O `shape` do `view` vai a `view-12`, e o estado salvo no formato velho volta aos padrões (a sub-aba e o cursor), como em toda change que mexeu na vista.
