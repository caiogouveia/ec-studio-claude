## Context

O motivo está em `proposal.md`. O comportamento está nos specs da change: `test-management`, `studio-modal-keyboard` e `studio-pane-layout`.

Hoje o painel tem 5 abas (`hooks/tabs.ts`, `TABS`). Cada acorde do prompt pega emprestada uma ação do próprio Claude Code, que só age numa janela dele, e o mod a captura com `Button action={…}`. O `ctrl+x 6` usa `settings:periodWeek` para o Workbench.

A aba Projeto já tem o padrão que esta change copia. Um script Python da skill (`skills/manual-tecnico/scripts/manual.py painel --json`) entrega JSON pronto, e a sub-aba só desenha. O estado de cada aba fica num valor de `$.state` declarado em `types/index.d.ts`. As esperas longas ficam fora do orçamento de 10 s dos hooks, porque um `$.process.run` não conta nesse tempo (change `manual-problems-bulk-pacing`).

## Goals / Non-Goals

**Goals:**
- Uma camada só para ler runners diferentes, testável sem o runner instalado.
- A aba lê só o que está em disco (`qualidade/`), então abrir o painel não roda testes.
- Preparar o terreno para as changes 2 (carga com k6) e 3 (refatoração e otimização): a skill `qualidade` e a pasta `qualidade/` já existem depois desta.

**Non-Goals:**
- Rodar testes em watch ou em segundo plano.
- Instalar dependências de cobertura.
- Mostrar a saída ao vivo, linha a linha. Durante a execução, a aba mostra a linha `rodando …`; o resultado aparece no fim.
- Mapear arquivo de código para arquivo de teste. O `a` só roda arquivos de teste.

## Decisions

### D1. `qualidade.py`, com o mod só desenhando
Um script novo, `skills/qualidade/scripts/qualidade.py`, é chamado como o `manual.py`: `python3 <script> <subcomando> … --raiz <raiz>`, sem shell. Tem três subcomandos:
- `detectar [--gravar]`: devolve o config que a detecção produz. Com `--gravar`, e sem `qualidade/config.json`, grava o config e o `qualidade/.gitignore` (`tmp/`). O mod chama `detectar --gravar` ao abrir a aba e guarda o hash do config gravado como aprovado (D10).
- `rodar --tipo todos|arquivo|falhados|cobertura [--alvo …]`: monta o argv (D2), pega a trava (D6), roda o runner, lê os arquivos de resultado e de cobertura, grava a execução de forma atômica (D4), poda o histórico (D4) e imprime o JSON da execução.
- `painel --json`: lê o config, o histórico e os cenários do OpenSpec, e devolve o que as quatro sub-abas desenham. Isso inclui `rodando` quando a trava existe e o dono está vivo.

*Por quê:* ler JUnit XML, Clover, JSON e o texto do Bun em Python é direto (`xml.etree`, `json`, `re`), e o mod não tem DOM nem bibliotecas. O padrão já existe e é testado no `manual.py` (`scripts/test-scripts.sh`). *Alternativa descartada:* parsers em TypeScript dentro de `hooks/`.

A skill `qualidade` ganha nesta change um `SKILL.md` curto, que já tem uso: deixa a pessoa pedir ao Claude "o que falhou na última execução" ou "qual arquivo tem menos cobertura", lendo `qualidade/` com o `painel`. As changes 2 e 3 acrescentam os modos dos agents.

### D2. Config e argv
O config tem os campos da spec "Configuração editável". `{res}` e `{cov}` viram caminhos fixos dentro de `qualidade/tmp/`: `resultado.xml` (junit), `resultado.json` (jest-json), `cobertura.xml` (clover), `cobertura.json` (pytest-cov), `cobertura.out` (go-cover) e, para json-summary, a pasta `cov`, de onde o script lê `cov/coverage-summary.json`. O `rodar` faz só isso com os argumentos: concatena os argv e troca `{res}`/`{cov}` dentro de cada elemento. Não procura flags nem as remove. Se a pessoa escreve `--log-junit` em `comando` e também em `args_resultado`, o runner recebe as duas.

Detecção, na ordem da spec:

| runner | marcador | `comando` | `args_resultado` | `formato` | `args_cobertura` | `formato_cobertura` |
|---|---|---|---|---|---|---|
| `claude-plugin` | `.claude-plugin/plugin.json` | `claude plugin test` | `[]` | `bun-texto` (stdout) | — | — |
| `pest` | `vendor/bin/pest` | `vendor/bin/pest` | `--log-junit {res}` | `junit` | `--coverage-clover {cov}` | `clover` |
| `phpunit` | `vendor/bin/phpunit` | `vendor/bin/phpunit` | `--log-junit {res}` | `junit` | `--coverage-clover {cov}` | `clover` |
| `vitest` | `vitest` em `package.json` | `npx vitest run` | `--reporter=junit --outputFile={res}` | `junit` | `--coverage.enabled --coverage.reporter=json-summary --coverage.reportsDirectory={cov}` | `json-summary` |
| `jest` | `jest` em `package.json` | `npx jest` | `--json --outputFile={res}` | `jest-json` | `--coverage --coverageReporters=json-summary --coverageDirectory={cov}` | `json-summary` |
| `pytest` | `pytest` em `pyproject.toml`, `pytest.ini` ou `requirements*.txt` | `python -m pytest` | `--junitxml={res}` | `junit` | `--cov --cov-report=json:{cov}` | `pytest-cov` |
| `go` | `go.mod` | `go test ./...` | `-json` | `go-json` (stdout) | `-coverprofile={cov}` | `go-cover` |

`comando_cobertura` começa igual a `comando`. Num projeto Laravel servido pelo lerd, o comando continua sendo `vendor/bin/pest`, rodado na raiz. O `lerd test` ficou de fora porque não gera JUnit. Um runner fora da tabela funciona quando a pessoa escreve o config à mão, com um dos formatos aceitos.

Filtros de `a` e `x`, sempre como argumentos separados e literais:
- `a`: o caminho do arquivo no fim, para Pest, PHPUnit, Vitest, Jest e pytest. No Go, o "arquivo" de um teste é a pasta do pacote, e o `a` troca o `./...` do comando por `./<pasta>` (a única exceção à regra de só concatenar).
- `x`, por runner:
  - Pest e PHPUnit: `--filter=<regex>`, com cada nome escapado (`re.escape`) e unido por `|`.
  - Vitest e Jest: `-t <regex>`, igual.
  - pytest: os node ids (`arquivo::classe::nome`, tirados do `classname` do JUnit), sem `-k`.
  - Go: `-run '^(<nomes escapados>)$'`.
- `claude-plugin`: `a` e `x` rodam tudo, com o aviso da spec.

Quando o runner precisa de um único argumento com regex, o escape garante que `(`, `[` ou `+` num nome de teste não mudem o filtro.

### D3. Cobertura indisponível
Um config sem `comando_cobertura` (o `claude-plugin` é assim) faz o `c` não rodar nada e dizer a mensagem da spec "Runner sem cobertura". Quando o arquivo de cobertura não aparece, o `rodar` procura na saída as mensagens conhecidas:

| runner | texto na saída | dica |
|---|---|---|
| pest, phpunit | `No code coverage driver` | `instale xdebug ou pcov` |
| vitest | `@vitest/coverage-v8` ou `@vitest/coverage-istanbul` | `instale @vitest/coverage-v8` |
| jest | — | o jest já traz a cobertura; cai no caso desconhecido |
| pytest | `unrecognized arguments: --cov` | `instale pytest-cov` |
| go | — | o go já traz a cobertura; cai no caso desconhecido |

Sem texto conhecido, a mensagem é `o comando não gravou a cobertura`, com as 40 primeiras linhas da saída. O resultado dos testes é gravado do mesmo jeito.

A cobertura de linhas vem de:
- Clover: `metrics/@coveredstatements` ÷ `@statements`, que no PHP são linhas;
- json-summary: `lines.pct`;
- pytest-cov: `totals.percent_covered`;
- Go: soma dos blocos com contagem > 0 ÷ total de blocos, ponderada pelo número de statements.

O total arredonda para uma casa (meio para cima). A diferença em pp é a subtração dos totais arredondados. A comparação só acontece quando `runner` e o argv de cobertura das duas execuções são iguais.

### D4. Formato normalizado, leitura e histórico
```json
{ "carimbo": "2026-12-20T14-03-11-482", "runner": "pest", "tipo": "todos",
  "comando": ["vendor/bin/pest", "--log-junit", "qualidade/tmp/resultado.xml"], "comando_cobertura": null,
  "duracao_ms": 18200, "saida": 1, "tempo_esgotado": false, "saida_inicio": "…40 linhas…",
  "testes": [{ "arquivo": "tests/Feature/LoginTest.php", "nome": "login com senha errada", "id": "…",
               "estado": "falhou", "ms": 120, "mensagem": "…" }],
  "cobertura": { "total": 72.6, "dica": null,
                 "arquivos": [{ "arquivo": "app/Http/Login.php", "pct": 41.0, "sem_cobertura": [[12, 30]] }] } }
```

Campos de cada teste:
- `estado`: `passou`, `falhou` ou `pulado`;
- `id`: o que o filtro do `x` usa (o node id no pytest);
- `mensagem`: cortada em 4 000 caracteres. `saida_inicio` guarda no máximo 40 linhas.

Leitura de cada formato:

| formato | arquivo | nome | estado e ms | mensagem |
|---|---|---|---|---|
| `junit` | `testcase/@file`; senão, `testsuite/@file`; senão, `@classname` com `.` virando `/` | `@name` | `failure`/`error` → falhou, `skipped` → pulado; `@time` × 1000 | texto de `failure`/`error` |
| `jest-json` | `testResults[].name`, relativo à raiz | `assertionResults[].fullName` | `status` (`passed`/`failed`/`pending`); `duration` | `failureMessages` unidas |
| `go-json` | o pacote (`Package`) | `Test` | `Action` `pass`/`fail`/`skip`; `Elapsed` × 1000 | as linhas `output` do teste |
| `bun-texto` | a última linha `<caminho>:` antes do teste | o texto entre `(pass\|fail\|skip) ` e ` [<ms>ms]` | a palavra; o número (uma falha de carregamento não traz `[ms]`) | as linhas recuadas logo depois do `(fail)`, até a linha vazia: é onde o `claude plugin test` imprime o erro |

Cada formato tem um fixture copiado de uma saída real em `skills/qualidade/tests/fixtures/`.

Tipos de execução e o que cada um alimenta:
- `todos` e `cobertura` são as **execuções completas**: alimentam a sub-aba Specs (a mais recente das duas) e os instáveis.
- Os Lentos usam só a última `todos`.
- `arquivo` e `falhados` só aparecem na Execução e servem ao `x`.

Gravação: escreve em `qualidade/tmp/<carimbo>.json.part` e faz `os.replace` para `qualidade/execucoes/`. O carimbo tem milissegundos; se mesmo assim existir, recebe o sufixo `-2`, `-3`… A poda roda depois da gravação, dentro da trava. Ela mantém as 30 mais recentes, mais a última `todos` e a última `cobertura`, se ficaram mais antigas.

### D5. Cenários do OpenSpec
O `painel` lê:
- `openspec/specs/**/spec.md`, cada um como uma linha;
- os deltas das changes ativas, `openspec/changes/*/specs/**/spec.md` (fora de `archive/`), uma linha por change.

Num delta, conta os `#### Scenario:` sob `## ADDED Requirements` e `## MODIFIED Requirements`, sem repetir nomes. `## REMOVED` e `## RENAMED` não entram. A comparação normaliza os dois lados com NFC, `casefold` e espaços colapsados, e testa se o título do teste começa com o nome do cenário. Os testes vêm da execução completa mais recente. O `painel` não chama o CLI `openspec`.

### D6. A execução fora do toque, e a trava
`t`, `a`, `x` e `c` agendam a execução com `$.clock.after(0, …)`, guardam `isRunning` no módulo e gravam `ec-studio.tests.running = '<comando curto>'`. O `rodar` é um `$.process.run` com `timeoutMs` de 600 000, o máximo que o engine aceita (dez minutos), e que não conta no orçamento dos hooks. Antes de rodar, a tecla pede ao script o argv que ele rodaria (`rodar --so-argv`): é esse argv que a confirmação mostra, e é ali que o script recusa o que não pode rodar (`x` sem falhas, `c` sem cobertura, `a` sem arquivo).

O próprio `qualidade.py` impõe o limite de 10 minutos:
- roda o runner num grupo de processos novo (`start_new_session`);
- ao passar de 585 s, mata o grupo com `SIGTERM` e, 5 s depois, com `SIGKILL`;
- grava a execução com `tempo_esgotado: true` e os testes já lidos.

Os 15 s entre o limite do script e o do mod existem para que o script encerre o runner e grave a execução antes de o engine cortar a chamada.

**Trava entre sessões:** antes de rodar, o script cria `qualidade/tmp/rodando.lock` com `O_CREAT|O_EXCL`, contendo o pid dele e o argv. Se o arquivo existe e o pid está vivo, sai com `outra execução em andamento neste projeto`. Se o pid morreu, a trava é velha: ele a apaga e tenta de novo. A trava sai num `finally`.

O `painel` informa `rodando` quando a trava está viva. Assim, depois de uma recarga (o `session.start` limpa `running`, como na D6 da `manual-problems-bulk-pacing`) ou com o painel fechado, a aba continua mostrando `rodando …` lendo do disco. Quando a execução termina, o `$.process.run` que esperava por ela lê o `painel` e redesenha.

**Recarga no meio de uma execução:** o `$.process.run` da instância antiga se perde, mas o runner segue e grava. A aba vê o resultado no próximo `painel`, que roda ao abrir a aba, com `r`, ou a cada 5 s enquanto `rodando` aparece no disco (um `$.clock.after` encadeado, que para quando a trava some).

### D7. Acordes
A aba Testes pega emprestada `settings:sortByTokens`, a ação que o `ec-spec` antigo usava em `ctrl+x 7` (`OLD_ONLY` em `install-keybindings.sh`). Ela só age na janela de estatísticas do Claude Code. O Workbench continua em `settings:periodWeek`, que passa ao acorde `ctrl+x 7`. Como a ação é o que decide, quem não migrar o `keybindings.json` continua abrindo o Workbench por `ctrl+x 6`.

Em `hooks/tabs.ts`:
- `TABS` ganha `{ tab: 'tests', short: 'Tst', label: 'Testes', action: 'settings:sortByTokens', chord: 'ctrl+x 6' }`;
- `WORKBENCH_CHORD` passa a `ctrl+x 7`;
- `TAB_DIGITS` e `RUN_CHORDS` mudam sozinhos (`1-6`);
- a tecla `6` em CODE vem de `COMMON_KEYS`, que já é gerado de `TABS`.

`install-keybindings.sh`, na ordem:
1. `--prune` tira os pares de `OLD_ONLY`. Sem `--prune`, um `ctrl+x 7` que ainda é o `settings:sortByTokens` do `ec-spec` é um conflito comum da junção: avisa, sugere `--prune` e não muda essa tecla, quer o `ctrl+x 6` já tenha migrado ou não.
2. Migração: se `ctrl+x 6` é `settings:periodWeek` e `ctrl+x 7` está livre, troca as duas e avisa. Se `ctrl+x 7` está ocupado, não mexe e avisa, com uma mensagem para o `ec-spec` (sugere `--prune`) e outra para qualquer outra ação (spec).
3. A junção que já existe, com a regra de conflito.

Se nada mudou, o arquivo não é regravado nem ganha `.bak`.

### D8. Estado e sub-abas
Em `types/index.d.ts`:
- `Tab` ganha `'tests'`;
- `View` ganha `testsSubtab: 'run' | 'coverage' | 'slow' | 'specs'`;
- `PluginState['ec-studio']` ganha `tests: Shaped<TestsState>`, com o retorno do `painel`, `running`, `error`, `isLoading`, o cursor e o arquivo aberto em cada sub-aba.

Uma `View` gravada antes, sem `testsSubtab`, é lida com `'run'`, pela regra de forma que já existe no mod. O `[`/`]` da aba usa `TESTS_SUBTABS` em `tabs.ts`, como `PROJECT_SUBTABS`. O código fica em `hooks/tests/`: `state.ts`, `run.ts` e `tab.tsx`.

### D9. `.gitignore` de `qualidade/`
O `.gitignore` é gravado junto com o config (`detectar --gravar`) e de novo pelo `rodar`, se faltar. Assim, `qualidade/tmp/` fica fora do git desde a primeira gravação. `execucoes/` e `config.json` são versionados, como a pessoa pediu.

### D10. Aprovação do config
A aprovação fica em `$.store`, na chave `ec-studio.tests.approved`, um mapa `<raiz do projeto>` → lista de hashes SHA-256 do conteúdo do config. Ela fica fora do repositório para que um clone não traga a aprovação junto. O `detectar --gravar` devolve o hash do que gravou, e o mod o aprova. Antes de rodar, o mod lê o config e compara o hash:
- se ele não estiver aprovado, a primeira tecla arma o dois-toques do mod (`hooks/confirm.ts`) com `rodar <argv>? <tecla> de novo confirma`;
- o segundo toque grava o hash e roda.

O mod passa o hash aprovado ao script (`rodar --hash <sha256>`). O script lê o config uma vez só, calcula o hash do que leu e, se for diferente, não roda: sai com `o config mudou desde a confirmação`, e a aba volta a pedir os dois toques. Assim, um `git pull` entre a confirmação e a execução não roda um comando que a pessoa não viu. A lista guarda os 20 hashes aprovados mais recentes por projeto; ao entrar o 21º, o mais antigo sai. A janela do dois-toques é a do mod, `CONFIRM_MS` (5 s).

## Risks / Trade-offs

- [30 JSONs versionados, um por execução, poluem o histórico do git] → O limite de 30 e a poda estão na spec. O README avisa e mostra como tirar `execucoes/` do git, se a pessoa preferir.
- [Mensagens de falha versionadas podem conter segredos impressos pelos testes] → `mensagem` e `saida_inicio` são cortadas. O README avisa que `qualidade/execucoes/` guarda saída de teste, e que vale revisar antes do commit num projeto com dados sensíveis.
- [Quebra do `ctrl+x 6` para quem já usa] → Migração no instalador, aviso no README e nota na publicação da próxima versão.
- [O cenário ligado pelo começo do título pode dar falso positivo] → Aceito, porque é a regra da entrevista. A comparação exige o nome inteiro do cenário como prefixo.
- [Uma suíte de mais de 10 minutos não termina pela aba] → A aba avisa, e a pessoa pode reduzir o comando no config (por exemplo, `--parallel`).
- [Os comandos do D2 mudam entre versões dos runners] → O config é editável, e cada formato tem um fixture real.
- [O polling de 5 s com uma execução viva custa uma chamada ao `painel` por ciclo] → Só acontece enquanto há trava viva e o painel está aberto.
