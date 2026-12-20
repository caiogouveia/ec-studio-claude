---
change: testing-tab
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-20

- [x] **[bloqueante]** (design.md D2, spec "Configuração editável") Como o `rodar` monta o argv quando a pessoa muda o `comando` ou usa um runner fora da tabela? O `{res}` às vezes vem colado na flag e às vezes separado, e no Go o resultado sai no stdout.
  - Elephant: o config agora separa `comando`, `args_resultado`, `comando_cobertura`, `args_cobertura`, `formato` e `formato_cobertura`. O argv final é só a concatenação desses campos, com `{res}`/`{cov}` trocados por caminhos fixos em `qualidade/tmp/`. O Go e o `claude-plugin` leem do stdout. O cenário "Comando ajustado à mão" agora mostra o argv exato. Atualizados: spec `test-management`, `design.md` D2 e a task 1.4.
- [x] **[bloqueante]** (spec "Rodar os testes", D6) Como funciona "uma execução por vez" com duas sessões, ou depois de uma recarga? Escrever e podar o histórico ao mesmo tempo pode corromper os arquivos.
  - Elephant: há uma trava em disco, `qualidade/tmp/rodando.lock` (`O_EXCL`, com o pid; uma trava de processo morto é descartada). A gravação é atômica (`.part` + `os.replace`), o carimbo tem milissegundos e ganha um sufixo se colidir, e a poda roda dentro da trava. O `painel` informa `rodando` a partir da trava, e a aba consulta de 5 em 5 s enquanto ela existir. Atualizados: a spec (cenário "Execução de outra sessão" e histórico atômico), D4, D6 e as tasks 1.5 e 3.2.
- [x] **[bloqueante]** (tasks 1.3, D4) Como os formatos diferentes de JUnit são lidos? O texto do `claude plugin test`, o JSON do Jest e o do Go não tinham um mapeamento de campos.
  - Elephant: o D4 ganhou uma tabela de leitura por formato (arquivo, nome, estado, ms e mensagem). O texto do `claude plugin test` foi conferido numa execução real: segue o formato do Bun, com um cabeçalho `caminho:` e linhas `(pass|fail|skip) nome [ms]`. A task 1.3 lista os fixtures reais de cada formato.
- [x] **[importante]** (spec "Detecção do runner", D1) Quem grava o `qualidade/config.json` ao abrir a aba, se o D1 diz que nada grava?
  - Elephant: o `detectar --gravar`, que o mod chama ao abrir a aba. Ele grava o config e o `.gitignore` juntos, e o hash do config fica aprovado. Atualizados: spec, D1, D9 e a task 3.1.
- [x] **[importante]** (proposal, D9) Um `qualidade/config.json` versionado é um comando que o painel executa. Um repositório clonado de terceiros pode trazer um comando malicioso.
  - Elephant: decidido com o usuário: confirmar todo config novo. Um config que o painel não gravou, ou que mudou, só roda depois de dois toques mostrando o argv completo. A aprovação fica em `$.store`, pelo hash do config. Novo requisito "Confirmação de um config que o painel não gravou", D10, INTENT e proposal atualizados.
- [x] **[importante]** (spec "Testes lentos" e "Cenários do OpenSpec") O que as sub-abas Lentos e Specs mostram sem execução completa? A poda pode apagar a última completa, e a cobertura deixa os tempos maiores.
  - Elephant: a poda nunca apaga a última `todos` nem a última `cobertura`. Os Lentos usam só a última `todos`, e mostram `nenhuma execução completa ainda: t roda todos os testes` quando ela não existe. A sub-aba Specs lista os cenários sem a contagem e mostra o mesmo aviso. Cenários novos foram acrescentados.
- [x] **[importante]** (spec "Testes instáveis") Um teste que falhou num `x` e passou num `t` seguinte é instável? E um conserto (falhou → passou)?
  - Elephant: as execuções de `a` e `x` não contam, e instável passou a significar duas ou mais trocas de resultado nas 10 execuções completas. Um conserto é uma troca só. O cenário "Falha consertada não é instável" substituiu a regra antiga, que contava esse caso como instável. Proposal atualizado.
- [x] **[importante]** (spec "Cobertura", D3) A detecção de cobertura indisponível só cobria três runners, e não havia um caso padrão. A diferença em pp é comparável depois de trocar o comando?
  - Elephant: o D3 ganhou uma tabela de dicas por runner e um caso desconhecido (`o comando não gravou a cobertura` mais o começo da saída). Também define de onde sai a cobertura de linhas em cada formato e como ela é arredondada. A diferença em pp só aparece com o mesmo runner e o mesmo argv; sem isso, a aba mostra `sem comparação: o comando mudou`. Cenários acrescentados.
- [x] **[importante]** (spec "Cenários do OpenSpec", D5) Quais cenários de uma change entram? E os MODIFIED e REMOVED? Não havia cenário para um projeto sem OpenSpec.
  - Elephant: entram os ADDED e MODIFIED, sem repetir nomes; REMOVED e RENAMED ficam de fora. O cenário "Projeto sem OpenSpec" foi acrescentado. Atualizados: spec e D5.
- [x] **[importante]** (spec "Rodar os testes") O que faz o `a` fora de um arquivo de teste? E o `x`, com nomes que têm caracteres de regex?
  - Elephant: o `a` vale nas sub-abas Execução e Lentos; nas outras, avisa (novo cenário). Não há mapeamento de código para teste (Non-Goal). No `x`, cada nome é escapado com `re.escape`, o pytest usa node ids e tudo roda sem shell (D2). A task 1.4 testa um nome com `(`, `[` e `+`.
- [x] **[importante]** (spec "Rodar os testes", tasks) Como se testam o tempo esgotado, "fechar o painel não interrompe" e a interrupção do processo?
  - Elephant: o limite de 600 s fica no `qualidade.py`, que mata o grupo de processos e grava `tempo_esgotado`. Ele é testado com um runner falso de `sleep` e o limite reduzido por uma variável de ambiente de teste (task 1.5). O mod testa o `exitCode -1` e o `rodando` com um `process.run` falso (task 4.2). O cenário "Painel fechado durante a execução" foi acrescentado.
- [x] **[importante]** (spec "Instalação dos atalhos", D7) O que o instalador faz quando `ctrl+x 7` está ocupado por outra coisa, numa segunda execução, ou com `--prune`?
  - Elephant: com `ctrl+x 7` ocupado, nenhuma das duas teclas muda e o script avisa. Rodar de novo não grava nada. O `--prune` roda antes da migração. Entraram quatro cenários novos e os casos de teste correspondentes na task 2.4.
- [x] **[importante]** (INTENT critérios) Que cenário verifica a tecla `6` em CODE?
  - Elephant: o cenário "Tecla 6 no CODE" foi acrescentado em `studio-modal-keyboard`, e as tasks 4.1 e 4.2 o cobrem.
- [x] **[importante]** (spec "Testes no Workbench") Essa coluna do Workbench é um escopo que ninguém pediu?
  - Elephant: decidido com o usuário: ela fica, porque todas as abas abrem no Workbench. INTENT (critério e entrevista) e proposal atualizados.
- [x] **[menor]** (D9) O `.gitignore` só era criado pelo `rodar`, depois do config. E as mensagens versionadas podem vazar segredos.
  - Elephant: o `.gitignore` agora é gravado junto com o config. O README (task 5.1) avisa sobre segredos na saída dos testes e mostra como tirar `execucoes/` do git. Risco registrado no design.
- [x] **[menor]** (spec "Teclas da aba Testes") O que fazem `f`, `e` e `r` em cada sub-aba?
  - Elephant: novo requisito "Teclas f, e e r da aba Testes", com o arquivo que o `e` abre em cada sub-aba.
- [x] **[menor]** (design Riscos, tasks 5) Onde ficam a versão 0.8.0 e a nota de quebra?
  - Elephant: a publicação fica fora desta change, porque o usuário sobe a versão quando publica, como na 0.7.0. O design fala em "nota na publicação da próxima versão", e o README (task 5.1) traz a nota de quebra.
- [x] **[menor]** (tasks 1.1) Um `SKILL.md` sem agents é necessário agora?
  - Elephant: sim. Ele já serve para perguntar ao Claude sobre a última execução, lendo o `painel`. Os agents entram nas changes 2 e 3 (D1).
- [x] **[menor]** (tasks 5.2, INTENT) O REVIEW.md citado não existia, e faltava uma conferência final de cobertura dos cenários.
  - Elephant: este é o REVIEW.md. Entrou a task 4.4: a própria sub-aba Specs confere que todos os cenários da `testing-tab` têm teste.

## Rodada 2 · 2026-12-20

Verificação: as respostas da rodada 1 aparecem nos artefatos. O goldfish trouxe 8 pontos novos, nenhum bloqueante.

- [x] **[importante]** (design.md D2, D3) Vitest e Jest gravavam a cobertura em `qualidade/tmp/cov` sem usar `{cov}`, e o script procuraria `cobertura.json`.
  - Elephant: para json-summary, `{cov}` passou a ser a pasta `qualidade/tmp/cov`, e o script lê `cov/coverage-summary.json` dela. Os `args_cobertura` dos dois usam `{cov}`. Atualizado: D2.
- [x] **[importante]** (tasks 4.4, INTENT) A sub-aba Specs só enxerga a suíte do mod, então os cenários testados em `test_qualidade.py` e em `test-scripts.sh` nunca apareceriam como cobertos.
  - Elephant: o critério do INTENT agora aceita os três lugares de teste. A task 4.4 parte da lista de cenários sem teste da sub-aba Specs e confere cada um com `grep -F` nos outros dois arquivos.
- [x] **[importante]** (spec "Cobertura") O que acontece com `c` no runner `claude-plugin`?
  - Elephant: nada roda, e a aba mostra a mensagem do novo cenário "Runner sem cobertura". O mesmo vale para um config sem `comando_cobertura`. Atualizados: spec e D3.
- [x] **[importante]** (D10) O config pode mudar entre a confirmação e a execução.
  - Elephant: o mod passa `--hash` ao `rodar`. O script lê o config uma vez só, confere o hash e não roda se ele mudou. Novo cenário "Config mudou depois da confirmação". Atualizados: D10 e as tasks 1.5 e 3.2.
- [x] **[menor]** (spec "Instalação dos atalhos") `ctrl+x 7` do `ec-spec` com `ctrl+x 6` já migrado.
  - Elephant: é o conflito comum da junção (avisa e sugere `--prune`). Novo cenário "ec-spec depois da migração", com caso de teste na task 2.4. Atualizado: D7.
- [x] **[menor]** (spec "Testes instáveis") Um teste pulado conta como troca de resultado?
  - Elephant: não. As execuções em que o teste foi pulado não entram na contagem.
- [x] **[menor]** (D10) O limite de 20 hashes e a janela do dois-toques não tinham regra.
  - Elephant: o mais antigo sai quando entra o 21º. A janela é o `CONFIRM_MS` do mod (5 s). Novo cenário "Confirmação expirada", e a spec cita os 20 hashes.
- [x] **[menor]** (spec "Teclas na ajuda") Faltavam `l` e `r`.
  - Elephant: as duas são teclas comuns do painel (`COMMON_KEYS`: "aciona a linha" e "atualiza"), não da aba. O cenário agora lista as teclas da aba e as comuns separadamente.

## Divergências na implementação · 2026-12-20

- [x] **[importante]** (D6) O `$.process.run` aceita no máximo dez minutos de `timeoutMs`: os 630 000 do design faziam o engine recusar a chamada, e a aba lia isso como tempo esgotado.
  - Elephant: o mod espera 600 000 ms e o script encerra a suíte aos 585 s (`QUALIDADE_LIMITE_S`), para gravar antes do corte. A promessa da spec ("no máximo 10 minutos") continua valendo; o README diz os 585 s. Atualizado: D6.
- [x] **[menor]** (D6, D10) A confirmação precisa mostrar o argv exato, e só o script sabe montá-lo.
  - Elephant: `rodar` ganhou `--so-argv`, que confere o config, monta o argv, devolve o hash do que leu e não roda nada. A tecla o chama antes de pedir os dois toques; as recusas (`sem-falhas`, `sem-cobertura`, `sem-alvo`) saem dali. Atualizado: D6.
- [x] **[menor]** (D4) O `claude plugin test` imprime a mensagem da falha nas linhas recuadas logo **depois** do `(fail)`, não antes; uma falha de carregamento (`the file did not load`) vem sem `[ms]`.
  - Elephant: o parser `bun-texto` segue a saída real, com fixture copiado de uma execução. Atualizado: D4.
- [x] **[menor]** (D2) No Go, o "arquivo" de um teste é a pasta do pacote, e `./<pasta>` junto com `./...` rodaria tudo.
  - Elephant: o `a` do Go troca o `./...` do comando por `./<pasta>`, a única exceção à regra de só concatenar. Atualizado: D2.
- [x] **[menor]** (tasks 1.8) As raízes de detecção não ficam em `fixtures/raizes/`: um `.claude-plugin/plugin.json` dentro do mod confundiria ferramentas que procuram plugins.
  - Elephant: os testes montam cada raiz numa pasta temporária. Os fixtures de saída (`fixtures/saidas/`) são de execuções reais, com os caminhos trocados por `/projeto`; o do PHPUnit não foi gerado (o JUnit do Pest é o mesmo formato), e o `jest.json` ganhou uma falha, porque a execução real não teve nenhuma.
- [x] **[menor]** (parser `junit`) O Pest repete o nome do teste no começo da mensagem da falha.
  - Elephant: o parser tira esse prefixo, para a primeira linha mostrada ser a da asserção.
- [x] **[menor]** (task 2.4) O `update.sh --migrate` chamava o instalador duas vezes (junção, depois `--prune`), o que gravaria dois `.bak` e avisaria do `ctrl+x 7` do `ec-spec` antes de podá-lo.
  - Elephant: como o instalador agora faz poda, migração e junção na ordem do D7, o `update.sh` o chama uma vez, com `--prune --yes`; o teste da migração espera um `.bak`.


## Conferência ao vivo · 2026-12-20

- [x] **[importante]** (task 5.2) `ctrl+x 6` e `ctrl+x 7` depois do instalador; `t` e `c` neste repositório (`claude-plugin`, com config escrito à mão) e num projeto Laravel do lerd (Pest); a confirmação de um config editado à mão.
  - Elephant: conferido pelo usuário no Claude Code, tudo funcionou como a spec descreve.
