# Revisão elephant-goldfish: project-tech-manual

## Rodada 1 (2026-12-18)

Três goldfish (intenção, lacunas e riscos, executabilidade) leram os artefatos, o `SKILL.md` e o `manual/status.md` de origem. Foram 24 perguntas, 4 delas bloqueantes. Todas foram respondidas com o código e com as respostas da entrevista, sem nova pergunta à pessoa.

### Intenção

- [x] **De onde vem "código sem módulo"; uma chamada ou três.** Uma só: `painel --json` embute a cobertura no formato de `cobertura --json`, e a validação também (spec "Saída do painel", "Leitura do manual pelo painel", D4).
- [x] **Status, cobertura e validar "pelo painel"; detalhe fora do Workbench.** A leitura automática roda os três. A linha do cursor mostra o detalhe abaixo dela, até 10 linhas (requisito novo "Detalhe do cursor na sub-aba Manual"). O `v` saiu, porque repetia o `r`.
- [x] **Trocar o tema sem requisito.** Requisito novo, "Trocar o tema de um manual": o tema é o `style.css` do projeto, e `indice`/`validar` não copiam nem sobrescrevem assets. Cenário "Tema próprio", tarefa 2.9.
- [x] **O que é "igual" ao original.** Byte a byte, só com a data de geração do `index.html` normalizada, para `status`, `cobertura`, `indice`, `validar` e `prompt` (spec "Manual existente sem configuração", tarefa 1.2).
- [x] **`c` com manual; cenários de `n` e `b`.** `c` só aparece e só responde sem manual (teste na 5.3). Requisito novo, "Campos de módulo novo e de benchmark", com os cenários "Módulo novo" e "Benchmark de change inexistente".
- [x] **Custo em todas as ações; minutos e tokens.** `u` e `n` mostram minutos e tokens, e `c` diz que cada módulo custa o mesmo. O cenário foi corrigido para `(~30 min, ~500 mil tokens)`, e entrou o caso de `u` num módulo.
- [x] **SKILL.md com texto do corePlatform.** Requisito novo, "Skill sem texto do corePlatform", com o cenário "Benchmark noutro projeto". A tarefa 3.3 reescreve a skill e confere com `grep`.
- [x] **`/ec-projeto` sem cenário.** Ele não muda. A tarefa 4.1 exige os testes atuais do `/ec-projeto` verdes.

### Lacunas e riscos

- [x] **(bloqueante) Raiz passada pelo painel; corePlatform em subpasta.** O painel passa a raiz do git da sessão. O script procura em `--raiz` e, não achando, nas subpastas de primeiro nível, em ordem alfabética (spec "Raiz do manual", cenário "Manual numa subpasta", D3).
- [x] **(bloqueante) `config.json` parcial; Laravel vazando.** Com `config.json`, cada campo ausente usa o `PADRAO_NEUTRO`. O `PADRAO_COREPLATFORM` só vale sem `config.json`, tudo ou nada (D2, cenário "Configuração parcial").
- [x] **`excluir` em todos os lados muda o corePlatform.** Sem `config.json`, `excluir` continua só no `backend`, como hoje. A tarefa 6.3 compara com dados reais, só com subcomandos de leitura, e o `indice` num clone temporário.
- [x] **Proibidos só como instrução; caminhos no `xdg-open`.** Agora está escrito: o painel só roda o `manual.py` e o `xdg-open`, e a proibição ao agente é instrução, não bloqueio (risco registrado). Requisito novo, "Abrir o manual no navegador": só `.html` de nome simples, por caminho absoluto, com o cenário "Arquivo suspeito".
- [x] **Regex inválida ou ReDoS; valor em outras saídas.** Requisito novo, "Configuração inválida": a regex inválida vira erro e é ignorada. As linhas são cortadas em 10 000 caracteres (ReDoS fica como risco aceito, limitado pelos 30 s). Os padrões fixos estão listados, e o valor não aparece em nenhuma saída, inclusive no `painel --json`.
- [x] **Concorrência de `i`; módulo sumido; texto livre no prompt.** Há uma fila única para as chamadas ao script, e o `i` durante uma leitura roda depois dela. O módulo sumido leva o cursor à primeira linha. O texto é limpo (sem quebras de linha nem `/` inicial, até 80 caracteres), e em `b` tem de ser uma change que existe.
- [x] **Dependência da port sem verificação; prosa do SKILL.md.** A tarefa 0.1 confere que a port está arquivada antes dos grupos 4 e 5. A prosa é tratada pela 3.3 e pelo requisito "Skill sem texto do corePlatform".
- [x] **`o`, `c`, `i` fora de contexto; `r`; dois toques; Esc nos campos.** Os dois toques funcionam como o `x` da sub-aba Issues: qualquer outra tecla desarma. O `r` entra no mapa da sub-aba. Esc ou vazio fecham o campo.

### Executabilidade

- [x] **(bloqueante) Fixture determinística e `DESATUALIZADO` reproduzível.** A tarefa 1.2 usa autor e datas fixos, `analisado` no hash do commit base e 4 arquivos alterados no módulo 02, e roda duas vezes com a mesma saída.
- [x] **(bloqueante) Formato das linhas, dois toques, campos, onde o `v` mostra.** O D7 traz o formato de cada linha, o comportamento dos dois toques e dos campos de `n`/`b`. O `v` saiu.
- [x] **Uma chamada ou três na leitura.** Uma: `painel --json` (ver Intenção).
- [x] **Como testar "Leitura lenta"; primeiro uso lento.** `MANUAL_MS` é passado como `timeoutMs`, e o mock do processo devolve o tempo esgotado sem esperar. Sem resultado anterior, a sub-aba mostra só o aviso (cenário atualizado, tarefa 5.1).
- [x] **Formato do `VERIFY.md`; projeto de teste; corePlatform só leitura.** O `VERIFY.md` segue o formato da port. A 3.4 usa um repositório em `$TMPDIR`, com a fixture `py` da 1.3. A 6.3 lista o que se roda no corePlatform e as teclas que não se usam lá.
- [x] **`segredos` e `limiar` fora da spec; `config.json` sem validação.** Os dois entraram em "Configuração do manual por projeto" (limiar padrão 3). Requisito novo, "Configuração inválida", e tarefa 2.3.
- [x] **SKILL.md com "rode a partir de corePlatform/".** Coberto pela 3.3 e pelo `grep`.
- [x] **`test-scripts.sh` e `release.sh`; lista de pronto.** O `release.sh` hoje não roda o `test-scripts.sh`. A tarefa 2.10 põe os testes do script no `test-scripts.sh` e faz o `release.sh` rodá-lo. A 6.2 lista os quatro comandos.

## Rodada 2 (2026-12-18)

Rodada feita porque a 1 teve bloqueantes. Dois goldfish (intenção; lacunas, riscos e executabilidade) leram os artefatos já corrigidos e o REVIEW.md. Foram 13 apontamentos, nenhum bloqueante.

### Intenção

- [x] **`criar` gerando 3 a 12 páginas (até 3 milhões de tokens).** O `criar` para em `config.json`, `modulos.json`, assets e índice, e diz o custo de `atualizar todos` (spec "Criar um manual", cenário "Criar não gera páginas", D9, tarefa 3.2).
- [x] **Itens além do INTENT (`o`, segredos e limiar no `config.json`, críticos agrupados, release).** Ficam, e o INTENT ganhou a seção "Decisões da revisão", que os registra: `o` é para ver o manual que a sub-aba resume, e os outros são segurança e verificação.
- [x] **Tema contra formato.** O INTENT agora diz que os assets são tema e o resto é formato. Os neutros só vão para manuais novos; o `excluir` em todos os lados só vale com `config.json`, que nenhum manual existente tem.
- [x] **Ações automáticas e skill única sem registro.** Estão registradas nas "Decisões da revisão". O modo `status` fica para quem usa o chat.
- [x] **`git rm` em pastas não rastreadas.** O D1 e a 6.1 usam `rm -r`, só depois de um `diff -r` confirmar que `tests/fixtures/original/` tem a fonte inteira (a 1.1 agora guarda tudo, inclusive `manual/`).

### Lacunas, riscos e executabilidade

- [x] **Segredo dentro de um problema ou evidência.** Requisito novo, "Segredo nos problemas do painel": o trecho sai como `[segredo omitido]`. Cenário "Chave num problema", tarefa 2.7.
- [x] **`analisado`, caminhos e globs vindos do projeto.** Requisito novo, "Valores do projeto conferidos": o hash tem de ser hexadecimal, os caminhos relativos e dentro da raiz, e há `--` antes dos caminhos no `git`. Cenário "Hash suspeito", tarefa 2.6.
- [x] **Commit de análise sumido; `git diff` falhando.** Requisito novo, "Análise que o git não acha": `alteracoes: null`, um aviso, e o resto segue. Na tela aparece `? alterados`. Cenário "Commit sumido".
- [x] **`no-python` contra tempo esgotado; `indice` morto no meio.** `python3 --version` uma vez separa os dois estados, e o tempo esgotado vem marcado pelo motor (D5). O `indice` grava num temporário e renomeia, com limite de 120 s (tarefa 2.8).
- [x] **Um `head` para dois repositórios.** `heads` por repositório; `alteracoes` soma os lados, e `alterados` diz o lado (D4, spec "Saída do painel").
- [x] **Fixture `py` sem tarefa; caminho temporário na comparação.** Tarefa 1.3 monta a fixture `py`. A comparação troca o diretório temporário por `<RAIZ>` (1.2).
- [x] **Detalhe e ações em `crit:` e `val:`.** Um crítico mostra a evidência e os módulos, `u` atualiza os módulos dele e `o` abre o primeiro. Uma validação mostra o texto inteiro, e `o` abre o arquivo dela. Ficou na spec "Detalhe do cursor na sub-aba Manual" e no D7, com testes na 5.2.
- [x] **`xdg-open` fixo; link simbólico para fora.** O mod é Linux, como o `o` da sub-aba Issues. O caminho real precisa ficar dentro do manual (spec "Abrir o manual no navegador", teste na 5.5).

Rodada 3: não necessária, porque a rodada 2 não teve bloqueantes.

Abertas: 0.
