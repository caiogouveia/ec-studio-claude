# Design

## Context

Motivação em `proposal.md`, requisitos em `specs/github-issues/spec.md`. O ponto de partida é a sub-aba Issues da change `port-ec-studio-claude-code`:

- `issues/gh.ts` fala com o `gh` da pessoa, sempre por argv (`run`), com `-R <repo>`; `issues/state.ts` guarda a lista no átomo `issues` e relê com `refreshIssues`.
- `issues/pane.tsx` já tem o fluxo de dois toques com campo: o comentário (`c`). O texto fica em `View.issueComment`/`issueCommentFor`; Enter (`keepComment`) guarda, volta ao CODE (`backToCode`) e arma `comment:<n>` com `confirmed`; o `c` seguinte publica; um `isPosting` de módulo ignora toques durante a publicação.
- As teclas das sub-abas: `TAB_KEYS.issues` para Issues e `TAB_KEYS.spec` para Changes, Detalhe, Docs e Deps, em `hooks/tabs.ts`. O `a` não está em nenhuma das duas (é o "stage de tudo" só da aba Git) nem nas comuns.
- `spec/parse.ts` lê o frontmatter do INTENT.md (`listOf`, `parseIssues`, `parseIntent`) e tem `toSave`, que grava um texto preservando as quebras de linha do original. A sub-aba Docs marca a edição em andamento com `View.editing`.

## Goals / Non-Goals

**Goals:**
- Um único fluxo de campo e dois toques para as duas origens (sub-aba Issues e change), no padrão do comentário.
- Gravar no INTENT.md só a linha do `issues`, sem reescrever o resto.

**Non-Goals:**
- Uma tela de formulário com campos separados de título e corpo.
- Desfazer uma issue criada (fechar fica com o `x` e o navegador).

## Decisions

### D1. Um campo, primeira linha é o título
O campo é um `Input` de 6 linhas. `splitIssueText(text)` (puro): tira as linhas em branco do começo; a primeira linha, aparada, é o título; o resto, sem as linhas em branco do começo e com o fim aparado, é o corpo.

Alternativa: dois campos (título e corpo). Rejeitada: dois focos em INSERT, e o `Input` do motor não navega entre campos; a convenção da primeira linha já é a do commit nesta aba vizinha.

### D2. Estado do rascunho
O `View` ganha `issueDraft: string` e `issueDraftFor: '' | 'repo' | <nome da change>`. `''` é sem campo aberto. O campo aparece na sub-aba em que foi aberto (Issues para `repo`; Changes e Detalhe para uma change). O texto fica guardado até publicar com sucesso ou até a pessoa apagá-lo; abrir de outra origem com rascunho de uma origem diferente substitui o rascunho, com dois toques (`substituir rascunho? a de novo`), como o `n` faz com o prompt. Na mesma origem, `a` reabre o rascunho como está, mesmo que o INTENT.md tenha mudado; esvaziar o campo e reabrir preenche de novo. O `shape` de `view` sobe um número acima do vigente na implementação (hoje `view-8`; a change `port-ec-studio-claude-code` pode subir antes); a subida descarta o estado salvo da vista, como em toda mudança de shape do mod, inclusive um comentário não publicado.

### D3. Os dois toques
- `a` com campo fechado: confere o estado da sub-aba Issues (`issues.failure`); com falha, mostra o aviso daquele estado e não abre. Senão, abre o campo (`focusField($, 'issue-draft')`), preenchido pelo D5 quando vem de uma change e o rascunho é de outra origem ou vazio.
- Enter: guarda o texto; título vazio não arma e avisa "falta o título"; título acima de 256 ou corpo acima de 65536 caracteres não arma e diz o limite; senão `backToCode` e arma `issue-new:<origem>` com o rótulo `publicar issue "<título cortado em 40>" em <repo>? a de novo`, ou `… em <repo> e ligar a <change>? a de novo` numa change. Se o texto menciona pessoas (`@usuário`), o rótulo acrescenta `· menciona @a, @b`: publicar notifica essas pessoas.
- A origem fica gravada em `issueDraftFor` ao abrir o campo; é ela, e não a seleção do fim da criação, que recebe o número.
- `a` armado: publica (D4). Qualquer outra tecla desarma (o `confirmed` já faz isso), o texto fica.
- `isCreating`, de módulo, como o `isPosting`, vale para todas as origens: enquanto uma criação roda, qualquer `a` é ignorado em silêncio.

Nas sub-abas Changes e Detalhe a origem é `chosen.specSelected`; sem change selecionada, o `tabKey('issue-new', 'a', …)` não é registrado.

### D4. Criar
`createIssue($, cwd, repo, title, body)`: `gh issue create -R <repo> --title=<título> --body=<corpo>` (60 s). A forma `--opção=valor` impede que um título ou corpo começado por `-` vire opção; com os dois, o `gh` não abre editor nem pergunta nada. O argv aguenta os 65536 caracteres do limite do corpo. A saída é a URL da issue; o número sai de `/issues/(\d+)\s*$`. Sem número na saída (versão estranha do `gh`): a issue foi criada, o painel avisa "issue criada" sem número e, numa origem de change, diz para conferir `issues` à mão.

Depois: esvazia o rascunho, `refreshIssues`, põe o cursor em `issue:<n>` se a sub-aba é Issues, e avisa `issue #<n> criada`.

Falha: `firstLine(stderr || stdout)`, desarma, o rascunho fica (o requisito "Falha ao criar a issue").

Falha ambígua (tempo esgotado, `-1`, ou erro de rede sem resposta HTTP): antes de dizer que falhou, `gh issue list -R <repo> --author @me --state open --search "<título> in:title" --limit 10 --json number,title,createdAt`; uma com o mesmo título e `createdAt` nos últimos 10 minutos conta como criada. Assim um segundo `a a` não duplica a issue.

Na origem change, depois de criar: a sub-aba e a seleção ficam como estão; a lista de issues é relida em segundo plano e a change mostra o número quando o INTENT.md for relido (D6).

Avisos: o toast é sempre `issue #<n> criada`. O que falta à mão (D6) não vai em toast, que sumiria: fica numa linha fixa na change (`View.issueTodo: { change, number }`), apagada quando a leitura do INTENT.md já traz o número.

### D5. Texto a partir do INTENT.md
`issueFromIntent(change, intentText)` (puro): título = o `# Intent: <título>` (sem o prefixo), senão o nome da change. Corpo, em Markdown, com as seções do INTENT.md que existirem, na ordem `## Objetivo`, `## Problema`, `## Critérios de sucesso`, copiadas como estão (sem comentários HTML), e a linha final `Change do OpenSpec: \`<nome>\``. Sem INTENT.md, só o título com o nome da change. O texto é lido de `<raiz da change>/INTENT.md` ao apertar `a`, não no render.

### D6. Acrescentar o número em `issues`
`addIssue(text, n)` (puro) devolve o texto novo, ou `undefined` quando não reconhece a forma (aí nada é gravado e vale a linha fixa do D4). Formas reconhecidas, sobre o frontmatter (entre um `---` na primeira linha e o próximo `---`, com `\n` ou `\r\n`):
- `issues: [12]` (inline) → `issues: [12, 13]`; `issues: []` → `issues: [13]`;
- inline com espaços ou vírgula final (`[ 12 , ]`) → `[12, 13]`;
- lista YAML (`issues:` seguido de `  - 12` ou `  - "12"`) → nova linha `  - 13` com o mesmo recuo da última;
- frontmatter sem `issues` → linha `issues: [13]` no fim do frontmatter;
- sem frontmatter → um frontmatter `---\nissues: [13]\n---\n` no começo;
- número já presente → texto igual.
- Não reconhecidas, devolvem `undefined`: `issues:` com comentário na linha, valor escalar (`issues: 12`), `---` de abertura sem o de fechamento, qualquer outra coisa.

A gravação usa `$.fs.write` sobre o texto relido na hora (não o da abertura do campo) e `toSave` para manter `\r\n`. Com `View.editing` apontando o INTENT.md dessa change, não grava: avisa `#13 criada; acrescente 13 em issues do INTENT.md`. Depois de gravar, `refreshSpec` faz a change mostrar o número.

Alternativa: pedir ao agente que edite o INTENT.md. Rejeitada: é uma linha determinística, e o agente fica livre para outra coisa.

### D7. Teclas e documentação
`TAB_KEYS.issues` ganha `{ key: 'a', words: 'nova issue' }`; `TAB_KEYS.spec` ganha `{ key: 'a', words: 'nova issue da change' }`. O teste "every key a tab draws in CODE is in the map" e o `check-docs` cobrem o resto. O README ganha o fluxo nas seções Sub-aba Issues e Specs.

## Risks / Trade-offs

- [Issue criada por engano é pública no repositório] → dois toques com título e repositório no rótulo; o texto nunca vai sozinho.
- [O INTENT.md mudou entre abrir o campo e publicar] → a gravação relê o arquivo na hora e só mexe na linha `issues`.
- [Saída do `gh issue create` mudar de formato] → sem número, a issue continua criada e o painel diz o que conferir; o teste cobre a saída de hoje.
- [Rascunho perdido ao trocar de origem] → substituir pede dois toques.

## Migration Plan

O `shape` novo de `view` descarta o estado salvo da versão anterior, que volta ao padrão. Release `minor`.

## Desvios na implementação

- **Botão `nova issue` no fim da lista, não no topo.** No topo, ele seria a primeira linha do cursor: ao entrar na sub-aba, `e`, `n` e `c` deixariam de agir na primeira issue. Ele fica abaixo das issues, como o "nova change" da sub-aba Changes. O botão e o cabeçalho do campo (`idraft`) ficam fora do `j`/`k`, como os botões de ação da issue.
- **O código ficou em `issues/draft.tsx`.** As duas origens usam esse módulo: a sub-aba Issues e as sub-abas Changes e Detalhe. `failureTitleOf` (em `gh.ts`) dá ao aviso da tecla `a` o mesmo texto que a sub-aba Issues mostra.
- **Change sem INTENT.md.** A issue é criada, mas o painel não cria um INTENT.md só com o frontmatter: vale a linha fixa `#<n> criada: acrescente <n> em issues do INTENT.md`, como nos outros casos em que o número não pôde ser gravado.
- **`issues:` com `#` depois de espaço, mesmo dentro dos colchetes (`[12, #15]`), conta como comentário**, como no YAML, e não é gravado (`addIssue` devolve `undefined`).
- **Falha ambígua.** Ela é a saída `-1` (tempo esgotado ou processo que não rodou) ou um erro de rede sem `HTTP nnn` na mensagem (`isAmbiguous`).
- **O botão `nova issue` some enquanto o campo da sub-aba Issues está aberto.** Nesse momento o cabeçalho do campo é o botão, com o mesmo rótulo; sem isso, o rótulo armado aparecia duas vezes.
