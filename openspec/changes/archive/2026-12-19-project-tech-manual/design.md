# Design

## Context

Motivação em `proposal.md`, requisitos em `specs/tech-manual/spec.md` e `specs/project-overview/spec.md`. As peças de hoje:

- **A fonte** (solta na raiz deste repositório): `manual-tecnico/` é a skill do corePlatform (`SKILL.md`, `scripts/manual.py` com 624 linhas e só a biblioteca padrão, `references/` com o prompt do subagente, a revisão do consolidado e a verificação visual, e `assets/index_template.html`); `manual/` são os cinco comandos `/manual:*`, cada um só apontando um fluxo da skill.
- **O acoplamento ao corePlatform** no script:
  - `raiz_backend()` exige `manual_tecnico/` na raiz do git ou em `corePlatform/`, e encerra com `sys.exit` no import;
  - `RAIZES_DOMINIO` são caminhos Laravel, e `metricas_codigo()` conta `app/**/*.php`, rotas, comandos Artisan, migrations e testes PHP;
  - o manifesto `modulos.json` tem `repositorios.backend` e `repositorios.frontend`, e os escopos usam as chaves `backend`, `frontend` e `excluir`;
  - o prompt (`references/prompt-modulo.md`) descreve Laravel 12 e Next.js 16 e a regra do banco do CLAUDE.md do corePlatform.
- **Os assets do manual** (`style.css` OceanBlue com fontes e logotipo em base64, `diagramas.js`, `_template_modulo.html`, `_template_benchmark.html`) moram em `manual_tecnico/assets/` do projeto, não na skill. Só o `index_template.html` é da skill.
- **O mod:**
  - a aba Projeto é `project/tab.tsx`, que desenha o `Overview` coletado por `project/collect.ts` a cada 20 s;
  - `TAB_KEYS.project` está vazio;
  - as sub-abas só existem na aba Specs (`SUBTABS`, `View.subtab`, linha desenhada em `pane/chrome.tsx`, `[`/`]` em `stepSubtab`);
  - o mod acha os próprios arquivos por `$.plugin.root` (como em `version.ts`);
  - `toPrompt` põe texto no prompt sem enviar.

## Goals / Non-Goals

**Goals:**
- Um `manual.py` só, no plugin, que lê um manual do corePlatform sem mudar nada nele e serve a qualquer outro projeto pela configuração.
- O painel lê o manual por saídas JSON do script, sem reimplementar o parse em TypeScript.
- Nenhuma escrita do painel além de `indice` (dois toques); o resto que escreve passa pelo agente.

**Non-Goals:**
- Reescrever o script em TypeScript.
- Mudar o formato de `modulos.json`, dos resumos ou das páginas.
- Atualizar o tema OceanBlue ou o corePlatform.

## Decisions

### D1. Onde fica cada peça
```
mods/ec-studio/skills/manual-tecnico/
  SKILL.md                      (modos: status, atualizar, indice, novo-modulo, benchmark, criar)
  scripts/manual.py
  references/prompt-modulo.md consolidado.md verificacao.md criar.md
  assets/index_template.html
  assets/novo/style.css diagramas.js _template_modulo.html _template_benchmark.html
  tests/test_manual.py tests/fixtures/core/ tests/fixtures/py/
```
Os cinco comandos viram modos de uma skill só, chamada como `/ec-studio:manual-tecnico <modo> [args]`. Um plugin pode trazer skills (`skills/` já tem `intent` e `review`), e uma skill com argumento substitui os cinco arquivos de comando com um ponto só de manutenção.

O `SKILL.md` aponta o script pelo diretório da skill ("Base directory for this skill"), nunca por `.claude/skills/…`. `manual/` e `manual-tecnico/` nunca foram commitados: no fim, saem com `rm -r`, depois de a cópia inteira estar no plugin e em `tests/fixtures/original/`.

Alternativa: registrar `/manual-status` etc. como comandos do mod (`$.command.register`). Rejeitada: o mod só registra comandos que ele mesmo executa; estes são pedidos ao agente.

### D2. Configuração e compatibilidade
`manual_tecnico/dados/config.json`, opcional:
```json
{
  "repositorios": { "app": "." },
  "raizes_dominio": ["src/app/"],
  "stack": "Python 3.13, FastAPI, SQLAlchemy",
  "proibidos": ["alembic upgrade", "pytest"],
  "metricas": [{ "glob": "src/**/*.py", "rotulo": "arquivos Python" }],
  "segredos": [{ "regex": "tok_[A-Za-z0-9]{32}", "rotulo": "token interno" }],
  "limiar": 3
}
```
- Sem `config.json`: `repositorios` vem do `modulos.json` (como hoje), `raizes_dominio` são as Laravel de hoje, `stack` e `proibidos` os do corePlatform, `metricas` as de `metricas_codigo()` de hoje, e `excluir` só no lado `backend`. Esses valores ficam numa constante `PADRAO_COREPLATFORM`, com o comentário de que existem para manuais anteriores à configuração. Ela é tudo ou nada: só vale sem `config.json`.
- Com `config.json`: cada campo ausente usa o `PADRAO_NEUTRO` (repositório `.` com o nome `app`, raízes = todas as pastas rastreadas fora de terceiros, stack "não descrita", sem `proibidos` extras, métrica = arquivos rastreados por linguagem, limiar 3). Nada do corePlatform vaza.
- Escopo dos módulos: as chaves de `escopo` são os nomes dos repositórios (`backend`, `frontend` no corePlatform; `app` num projeto de um repositório), mais `excluir`, que com `config.json` vale para todos os lados.
- Validação do `config.json`: JSON inválido sai com código 3; campo desconhecido é aviso; repositório inexistente e regex que não compila são erros, e a regex com erro é ignorada na varredura.
- Regras fixas que valem mesmo com `config.json`: nada de migrations, seeders, testes ou comandos de banco. `proibidos` só acrescenta.

### D3. Raiz sem `sys.exit` no import
`raiz_backend()` vira `achar_raiz(arg)`, chamada em `main()`: a base é `--raiz`, senão a raiz do git, senão `cwd`; aceita `manual_tecnico/` na base ou na primeira subpasta de primeiro nível, em ordem alfabética, que o tiver (o caso `corePlatform/`). O painel passa sempre a raiz do git da sessão, então o corePlatform é achado pela subpasta. Sem achar: `sys.exit(2)` com a mensagem. Os testes importam o módulo sem precisar de um manual.

### D4. Saídas JSON
- `status --json` (já existe), mantido.
- `cobertura --json`: `{ total, grupos: [{ grupo, arquivos: [...] }] }`.
- `painel --json`, novo, numa só chamada para o painel: `{ raiz, heads: { <repo>: <hash> }, limiar, modulos: [{ num, titulo, arquivo, alteracoes (soma dos lados, ou null se algum lado falhou), desatualizado, problemas: { Crítica: [...], Alta: [...], Média: [...], Baixa: [...] }, alterados: [{ lado, arquivo }] }], criticos: [{ txt, evid, modulos: [...] }], contagem, benchmarks: [{ titulo, data, resumo, arquivo, destaques }], validacao: { erros: [{ txt, arquivo, linha, segredo }], avisos: [...] }, cobertura: <igual a cobertura --json> }`. Mensagens de segredo levam só o rótulo do padrão, e `txt`/`evid` de problemas que casam com um padrão saem com o trecho trocado por `[segredo omitido]`.
- Valores do projeto: `analisado` casa com `^[0-9a-f]{7,40}$`; caminhos de `repositorios`, `escopo` e `metricas` são relativos e, resolvidos, ficam dentro da raiz; os `git` levam `--` antes dos caminhos. Valor que falha vira erro em `validacao` e é ignorado. Commit `analisado` ausente (`git cat-file -e` falha) ou `git diff` com erro dá `alteracoes: null` e um aviso no módulo.. Os críticos são agrupados pelo texto normalizado (minúsculas, espaços colapsados), para o mesmo problema em dois módulos aparecer uma vez com os dois números.
- Erros de leitura (resumo ausente, JSON inválido) não derrubam o `painel`: entram em `validacao.erros`.

### D5. A leitura no mod
- `project/manual.ts`: `readManual($, root)` roda `python3 <plugin>/skills/manual-tecnico/scripts/manual.py painel --json --raiz <root>` (30 s) e devolve `{ kind: 'ok', data } | { kind: 'none' } | { kind: 'no-python' } | { kind: 'failed', error }`. Código 2 é `none`; o processo que não inicia (`python3` ausente, erro de spawn sem tempo esgotado) é `no-python`; o resultado marcado como tempo esgotado pelo motor é `isStale`. A verificação do `python3` é feita uma vez com `python3 --version`, para não confundir os dois casos.
- `indice` escreve num arquivo temporário ao lado e renomeia (`os.replace`), para um processo morto no meio não deixar um `index.html` truncado. O `indice` pelo painel tem limite de 120 s.
- Átomo `manual` (`shape: 'manual-1'`): `{ isRead, isLoading, result, at, isStale }`. Uma fila só para as chamadas ao script (leitura e `indice`), como `refreshIssues`: um pedido durante uma chamada agenda uma só leitura depois. O tempo é `MANUAL_MS = 30_000`, passado como `timeoutMs` ao `$.process.run`; o resultado de tempo esgotado do motor guarda o resultado anterior com `isStale` (ou nenhum). Nos testes, o mock do processo devolve esse resultado direto, sem esperar 30 s.
- Gatilhos: a primeira vez que a sub-aba aparece, `r`, depois de `i` e no fim de cada turno (o hook que já relê o `overview`), sempre só com a sub-aba à vista. O fim do turno cobre o que o agente mudou ao seguir a skill. Não entra no ciclo de 20 s do `overview`: o `painel` roda um `git diff` por módulo.

### D6. Sub-abas da aba Projeto
- `View.projectSubtab: 'summary' | 'manual'` (padrão `summary`), separado de `View.subtab` (Specs), para trocar de aba não perder a sub-aba de cada uma.
- `PROJECT_SUBTABS` em `tabs.ts`; `chrome.tsx` desenha a linha de sub-abas da aba ativa; `[`/`]` (`stepSubtab`) passa a valer na aba que tem sub-abas, e as palavras do mapa mudam de "(Specs)" para "(Specs e Projeto)".
- `/ec-projeto` continua imprimindo o Resumo.

### D7. A sub-aba Manual
- Seções, nesta ordem: cabeçalho (raiz do manual, contagem por urgência, aviso de `isStale`); **Críticos** (até 5, com `+N`; linha `crit:<i>`: `● <texto> · <NN, NN>`); **Módulos** (`mod:<NN>`: `<NN> <título> · <N> alterados[ · DESATUALIZADO] · <badges>`); **Sem módulo** (`cob:<grupo>`: `<grupo> · <N> arquivos`); **Benchmarks** (`bench:<arquivo>`: `<data> <título>`); **Validação** (`val:<i>`). Todas são linhas de cursor (`act`). O detalhe do cursor aparece abaixo da linha, até 10 linhas, como os botões da issue do cursor na sub-aba Issues.
- Teclas (`TAB_KEYS.project`, registradas só na sub-aba Manual): `u`, `n`, `b`, `c` (só sem manual), `i`, `o`, além do `r` de atualizar. Nenhuma é comum, e a aba Projeto não tinha nenhuma. Não há `v`: cada leitura já valida.
- `u`: no `mod:<NN>`, `atualizar <NN>` com `(~15 min, ~250 mil tokens)`; fora, `atualizar alterados` com `atualizar <N> módulos (~<15·N> min, ~<250·N> mil tokens)`; sem desatualizados, avisa "nada desatualizado". O número vem do resultado lido: se o módulo sumiu numa releitura, o cursor cai na primeira linha, como nas outras listas.
- `n` e `b`: campo de uma linha, como o de comentar uma issue. Esc ou vazio fecha. O texto perde quebras de linha e `/` inicial e fica em 80 caracteres. Em `b`, o nome tem de ser uma pasta de `openspec/changes/` ou `openspec/changes/archive/*-<nome>`. Enter põe o pedido no prompt (`toPrompt`).
- `i`: dois toques com `confirmed`, como o `x` de fechar uma issue; entra na fila do script, e depois vem a releitura (que já valida). Se o agente está mudando o manual ao mesmo tempo, o índice sai do que estava no disco, e a releitura do fim do turno mostra o resultado.
- `o`: o mod é Linux e usa `xdg-open`, como o resto do painel (o `o` da sub-aba Issues). Aceita só `arquivo` que casa com `^[A-Za-z0-9_][A-Za-z0-9_.-]*\.html$`; abre `xdg-open <raiz absoluta>/manual_tecnico/modulos/<arquivo>`, `…/docs/<arquivo>` (benchmark) ou `…/index.html`. O caminho real (`realpath`) precisa ficar dentro de `manual_tecnico/`. Fora disso: `arquivo inválido no manifesto`. Num `crit:`, abre o primeiro módulo dele; num `val:`, o arquivo da mensagem, se houver.
- Detalhe de `crit:`: a evidência e os módulos. De `val:`: o texto inteiro. `u` num `crit:` atualiza os módulos dele; em `val:` e `bench:`, `u` vale como fora de módulo.
- Workbench: `workbench/body.tsx` ganha o caso da aba Projeto na sub-aba Manual, com o detalhe pelo prefixo do cursor (`mod:`, `cob:`, `bench:`).

### D8. Tema neutro
`assets/novo/style.css`: as mesmas classes que o `style.css` do corePlatform usa (`card`, `grid`, `callout why/ok/bad/warn`, `table-wrap`, `ok-list`, `bad-list`, `sev sev-*`, `tag`, `mermaid`, `stats`, `topbar`, TOC), com variáveis para `prefers-color-scheme: light` e `dark`, `system-ui` e `ui-monospace` como fontes e nenhum `url(` externo. Os templates de módulo e de benchmark são os do corePlatform sem o logotipo. O `diagramas.js` lê as cores das variáveis CSS em vez de `TEMA_CLARO`/`TEMA_ESCURO` fixos. Um teste confere que toda classe usada nos templates existe no `style.css` neutro.

### D9. Criar um manual
O `criar` para na configuração (decisão da revisão: gerar 3 a 12 páginas num pedido passaria de 3 milhões de tokens).
O modo `criar` (`references/criar.md`) manda o agente:
1. ler a árvore e as linguagens (a aba Projeto já tem; o agente usa `git ls-files`);
2. propor `config.json` e de 3 a 12 módulos com escopos que não se sobrepõem;
3. esperar a confirmação;
4. gravar `config.json` e `modulos.json`;
5. copiar `assets/novo/*` para `manual_tecnico/assets/` e rodar `indice`;
6. dizer quantos módulos há e que `atualizar todos` (ou `u` no painel) gera as páginas, com o custo.

## Risks / Trade-offs

- [Generalizar o script muda o resultado no corePlatform] → `PADRAO_COREPLATFORM` reproduz os valores de hoje; um teste com uma fixture no formato do corePlatform compara `status`, `cobertura`, `indice` e `validar` com a saída do script original (`manual-tecnico/scripts/manual.py`, guardado na fixture antes de sair da raiz).
- [`python3` ausente] → estado `no-python` só na sub-aba Manual.
- [`painel` lento em repositórios grandes] → 30 s, leitura fora do ciclo de 20 s, resultado anterior com aviso.
- [O agente gasta muito ao atualizar vários módulos] → o rótulo de `u` diz o custo, e a skill mantém a confirmação acima de 4 módulos.
- [Tema neutro diverge dos templates do corePlatform] → os templates neutros nascem dos do corePlatform; o teste de classes pega a diferença.
- [Regex de segredo do projeto lenta (ReDoS)] → o `re` do Python não tem limite de tempo; a varredura corta cada linha em 10 000 caracteres. Um projeto que se sabote com a própria regex só atrasa o próprio painel, que tem o limite de 30 s.
- [A proibição de comandos de banco é só instrução] → o mod não intercepta comandos; projetos que precisam de bloqueio usam um hook próprio, como o corePlatform já faz.
- [A fixture não cobre os dados reais] → a tarefa 6.3 compara o script do plugin com a cópia do corePlatform no próprio corePlatform, só com subcomandos de leitura, e o `indice` num clone temporário.

## Migration Plan

Nada a migrar em projetos: sem `config.json`, o comportamento é o de hoje. O corePlatform segue com a cópia dele até alguém decidir trocar (fora desta change). Release `minor`. Rollback: versão anterior do plugin; os dados do manual não mudam.

## Desvios na implementação

- **Template de índice do corePlatform em `assets/legado/`.** O `index_template.html` do corePlatform tem o diagrama de arquitetura dele e por isso não cabe na skill genérica. Ficou em `assets/legado/index_template.html`, usado só por um manual sem `config.json` (o do corePlatform), para o `indice` sair igual ao de hoje. Um manual com `config.json` usa o `_template_indice.html` do próprio projeto (`manual_tecnico/assets/`, parte do tema dele) ou, sem ele, o neutro de `assets/novo/`. A busca por texto do corePlatform (3.3) exclui `assets/legado/`; um teste (`SkillGenerica`) faz a mesma busca.
- **Placeholder `{{PROJETO}}`.** O índice neutro mostra o nome da pasta do projeto; o template legado não o usa.
- **Linha nas mensagens de segredo.** `possível segredo (<rótulo>) em <arquivo>:<linha>`: a linha ajuda a achar o valor sem o mostrar.
- **Repositórios ao lado da raiz do manual.** `caminho_repo` aceita um caminho dentro da pasta-mãe da raiz do manual, como o `../coreFrontend` do corePlatform; o que sai dela, um caminho absoluto, `..` além disso ou `-` no início, é recusado. Um link simbólico que leva para fora também é recusado (visto na 6.3).
- **Fixture `core`: o módulo desatualizado é o 05**, não o 02, porque a spec usa o 05 nos cenários.
- **`painel --json` com `--profundidade` 2 por padrão**, como o `cobertura`.
- **Módulos ainda não analisados.** Um manual com `config.json` recém-criado tem módulos sem página, sem resumo e sem `analisado`. O script trata esse estado como válido: o `validar` dá aviso (`NN: ainda não analisado`), não erro; o índice mostra o cartão "ainda não analisado" sem link e diz "nenhum módulo analisado ainda"; o `painel --json` ganhou `analisado` e `pendente` em cada módulo. Sem `config.json`, nada muda.
- **`scripts/test-scripts.sh` foi estendido**, não substituído: os testes do `manual.py` entraram como mais uma seção dele.
- **Pedido ao prompt só com o prompt vazio.** `u`, `n`, `b` e `c` não põem o pedido por cima de um rascunho: avisam `o prompt tem um rascunho: envie ou apague antes`. Um comando da skill no meio de um texto não funcionaria, e trocar o texto perderia o rascunho.
- **`l` numa linha do Manual faz o que o `o` faz** (abre a página do item, ou o índice).
- **Esc no campo de `n`/`b`.** No painel, Esc devolve o teclado ao prompt; o campo fecha aí, junto com o que o painel já desfazia ao sair do CODE (`syncMode`), e também quando o anel sai dele.
- **Custo em milhões a partir de mil mil tokens** (`~1,5 milhão de tokens` para 6 módulos), como o cenário "Criar não gera páginas" escreve; o `criar.md` manda o agente escrever igual.
- **Tempo esgotado.** O motor rejeita a chamada que passa do limite; o mod reconhece o caso pela mensagem (`timed out`/`timeout`). Os testes simulam com um `deny` do hook; o texto exato do motor num tempo esgotado real não foi visto.
- **Testes do mod em `tests/manual.test.tsx`**, não em `tests/project.test.tsx`, porque usam o mundo compartilhado (`tests/world.tsx`), que ganhou `fail` (uma chamada que rejeita) e `hold` (uma chamada que espera). O átomo `view` passou a `view-10`.
- **Tema ausente ao atualizar.** Na sessão real (3.4), o manual da fixture não tinha `assets/`, e o agente copiou o tema de `assets/novo/` por conta própria. O passo 0 do modo `atualizar` passou a mandar isso.
