## 1. Script `qualidade.py` (D1–D5, D9)

- [x] 1.1 Criar `mods/ec-studio/skills/qualidade/SKILL.md`. Ele descreve como ler `qualidade/` com o `painel` para responder sobre os testes; os agents ficam para as changes 2 e 3. Criar também `skills/qualidade/scripts/qualidade.py`, com o esqueleto de argparse (`detectar`, `rodar`, `painel`, `--raiz`).
- [x] 1.2 `detectar [--gravar]`: os marcadores, a ordem e os valores da tabela D2. `--gravar` escreve `config.json` e `.gitignore` e imprime o hash do config. Fixtures em `skills/qualidade/tests/fixtures/raizes/`: uma raiz por runner, uma com `.claude-plugin/plugin.json` e `vendor/bin/pest` juntos, e uma vazia.
- [x] 1.3 Parsers dos quatro formatos de resultado (tabela de leitura do D4) e das quatro coberturas (D3). Fixtures em `skills/qualidade/tests/fixtures/saidas/`, copiados de saídas reais: JUnit do Pest, do Vitest e do pytest, JSON do Jest, `go test -json`, o texto do `claude plugin test` deste repositório com uma falha, Clover, json-summary, o JSON do pytest-cov e um coverprofile.
- [x] 1.4 `rodar`, a montagem do argv: o config, com os erros de JSON inválido e de `comando`/`formato` ausentes; a concatenação com a troca de `{res}`/`{cov}`; e os filtros de `a` e `x` por runner, com escape (D2). Testar o argv exato do cenário "Comando ajustado à mão" e um nome com `(`, `[` e `+`.
- [x] 1.5 `rodar`, a execução: a conferência do `--hash` contra o config lido (D10); a trava `rodando.lock` (`O_EXCL`, pid vivo, trava velha); o grupo de processos e o limite de 600 s com `SIGTERM`/`SIGKILL` e `tempo_esgotado` (testado com um runner falso de `sleep` e o limite baixado por uma variável de ambiente só de teste); a gravação atômica com carimbo em ms e sufixo; a poda que preserva a última `todos` e a última `cobertura`; os cortes de `mensagem` e de `saida_inicio`; e a recriação do `.gitignore`.
- [x] 1.6 `rodar`, os casos da spec "Resultado da execução" e do D3: o código de saída sem resultado, as dicas de cobertura da tabela, o caso desconhecido, o `claude-plugin` sem cobertura e o `a`/`x` rodando tudo no `claude-plugin`.
- [x] 1.7 `painel --json`, que devolve:
  - a última execução;
  - a última com cobertura e a diferença em pp, só com o mesmo argv;
  - os 10 mais lentos da última `todos`;
  - os instáveis, com duas ou mais trocas nas 10 completas;
  - os cenários (D5: ADDED e MODIFIED, sem REMOVED, NFC + `casefold`, prefixo);
  - `rodando`, a partir da trava viva;
  - os estados sem execução completa e sem OpenSpec.
- [x] 1.8 `skills/qualidade/tests/test_qualidade.py`, com um teste para cada cenário da spec `test-management` que o script cobre. O nome do teste começa com o nome do cenário. Ligá-lo em `scripts/test-scripts.sh`, como o `test_manual.py`.

## 2. Abas e acordes (D7, D8)

- [x] 2.1 `types/index.d.ts`: `Tab` com `'tests'`, `View.testsSubtab`, `TestsState`, `PluginState['ec-studio'].tests`, e a chave de `$.store` da aprovação (D10).
- [x] 2.2 `hooks/tabs.ts`:
  - a entrada `tests` em `TABS` (`settings:sortByTokens`, `ctrl+x 6`);
  - `WORKBENCH_CHORD = 'ctrl+x 7'`;
  - `TESTS_SUBTABS` e `stepTestsSubtab`;
  - `TAB_KEYS.tests` com `t`, `a`, `x`, `c`, `f`, `e`, `y` e `@`;
  - o texto de `[`/`]` citando Testes.
- [x] 2.3 `keybindings.example.json`: `ctrl+x 6` → `settings:sortByTokens` e `ctrl+x 7` → `settings:periodWeek`. Ajustar `tests/tabs.test.tsx` e `scripts/check-docs.mts` para os 8 acordes.
- [x] 2.4 `scripts/install-keybindings.sh`, a ordem do D7: `--prune`, depois a migração, depois a junção. Sem mudança, o arquivo não é regravado. Em `scripts/test-scripts.sh`, um caso para cada cenário de "Instalação dos atalhos":
  - Tecla ocupada;
  - Atalho antigo do Workbench;
  - ctrl+x 7 do ec-spec;
  - ctrl+x 7 do ec-spec com --prune;
  - ctrl+x 7 ocupado por outra coisa;
  - ec-spec depois da migração;
  - Segunda execução.

## 3. A aba no painel (D6, D8, D10)

- [x] 3.1 `hooks/tests/state.ts`:
  - a chamada ao `detectar --gravar` ao abrir a aba, aprovando o hash devolvido;
  - a leitura do `painel` por `$.process.run`;
  - `running` e `error`;
  - a regra de forma para uma `View` antiga sem `testsSubtab`.
- [x] 3.2 `hooks/tests/run.ts`:
  - `t`, `a`, `x` e `c` agendados com `$.clock.after(0, …)`;
  - a aprovação do config pelo dois-toques do `hooks/confirm.ts`, com o `--hash` passado ao `rodar` e os 20 hashes mais recentes por projeto (D10);
  - a guarda de uma execução por vez no módulo;
  - `timeoutMs` de 630 000;
  - as mensagens de trava ocupada e de tempo esgotado;
  - o `painel` relido no fim;
  - o polling de 5 s enquanto o `painel` diz `rodando`;
  - `running` limpo no `session.start`.
- [x] 3.3 `hooks/tests/tab.tsx`:
  - Execução: a linha de resumo, os arquivos com falha primeiro, `l` abrindo os testes, a primeira linha da falha;
  - Cobertura: o total com vírgula, os pp ou `sem comparação`, os arquivos do menor para o maior, as dicas;
  - Lentos: os 10 mais lentos e os instáveis;
  - Specs: `k de n`, `l` nos cenários sem teste, e os estados sem execução completa e sem OpenSpec;
  - os estados vazio, sem runner e config inválido;
  - `a` fora de Execução e Lentos;
  - `f`, `e` (o arquivo por sub-aba) e `r`;
  - `y`/`@` com a falha.
- [x] 3.4 `hooks/register.tsx` e `hooks/pane/chrome.tsx`: desenhar a aba e a linha `Execução  Cobertura  Lentos  Specs`, e ler o histórico ao abrir a aba e com `r`.
- [x] 3.5 `hooks/workbench/body.tsx`: a coluna direita da aba Testes (spec "Testes no Workbench").

## 4. Testes do mod

- [x] 4.1 `tests/tabs.test.tsx`: `6 Tst` na doca, `Testes` largo, as sub-abas, `ctrl+x 6` e `ctrl+x 7`, a tecla `6` em CODE e as teclas da aba na ajuda.
- [x] 4.2 `tests/tests-tab.test.tsx` (novo), com um `process.run` falso que devolve o JSON de `detectar`, `rodar` e `painel`. Ele cobre o `exitCode -1` com `timed out` e o `painel` com `rodando`. Um teste para cada cenário das specs `test-management` (os que o mod desenha ou decide), `studio-modal-keyboard` ("Aba Testes pelo prompt", "Workbench pelo prompt", "t na aba Testes", "Tecla 6 no CODE", "Teclas na ajuda") e `studio-pane-layout`, com o nome do cenário no começo do título.
- [x] 4.3 Rodar `claude plugin test` e `claude plugin validate .` em `mods/ec-studio`, e `scripts/test-scripts.sh`: tudo passando.
- [x] 4.4 Conferência final. A sub-aba Specs lê só a suíte do mod (`claude plugin test`), então ela mostra quais cenários da `testing-tab` estão sem teste em `mods/ec-studio/tests/`. Cada cenário dessa lista precisa ter teste com o nome dele em `skills/qualidade/tests/test_qualidade.py` (os do script) ou em `scripts/test-scripts.sh` (os do instalador), conferido com `grep -F`. O que não estiver em nenhum dos três ganha teste antes de marcar esta tarefa.

## 5. Documentação e conferência ao vivo

- [x] 5.1 `mods/ec-studio/README.md`:
  - a aba Testes: sub-abas, teclas, runners, os campos do config e a aprovação;
  - `qualidade/`: o limite de 30, o que é preservado, o aviso sobre segredos na saída dos testes e como tirar `execucoes/` do git;
  - a tabela de acordes com `ctrl+x 6` e `ctrl+x 7`;
  - a nota de quebra do atalho do Workbench, com o comando do instalador.
- [x] 5.2 Conferir no Claude Code, ao vivo:
  - `ctrl+x 6` e `ctrl+x 7` depois do instalador;
  - `t` e `c` neste repositório (runner `claude-plugin`) e num projeto Laravel do lerd (Pest);
  - a confirmação de um config editado à mão.

  Registrar o resultado no `REVIEW.md` desta change.
