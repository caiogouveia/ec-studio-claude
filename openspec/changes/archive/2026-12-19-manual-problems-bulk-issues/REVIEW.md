---
change: manual-problems-bulk-issues
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-19

Três goldfish (intenção, lacunas e riscos, executabilidade). 22 perguntas, 11 depois de juntar as duplicadas. Nenhuma bloqueante.

- [x] **[importante]** (spec.md, Confirmação do lote) Qual é a janela de confirmação, e o que acontece quando ela expira? (as três lentes)
  - Elephant: 5 segundos (`CONFIRM_MS = 5000` em `hooks/confirm.ts`). Expirada, o botão volta ao rótulo normal e o próximo toque só arma. Artefato atualizado: `spec.md` (requisito com os 5 segundos e cenário "Segundo toque tarde demais"); `tasks.md` (teste com `w.clock.advance(6000)`).
- [x] **[importante]** (spec.md, Confirmação do lote) A mudança da contagem desarma sem cenário; o que é "outra tecla"? (as três lentes)
  - Elephant: qualquer tecla diferente da que armou desarma (`beforeKey`), `r` e `f` inclusive. A chave armada leva a contagem, então uma contagem nova arma de novo em vez de criar. Artefato atualizado: `spec.md` ("Qualquer outra tecla" e cenário "Contagem mudou entre os toques"); `tasks.md` (teste novo).
- [x] **[importante]** (spec.md, Criação do lote) O que o painel diz quando a releitura do segundo toque falha? (as três lentes)
  - Elephant: o mesmo texto do `a` (`linksBlockOf`): `não consegui conferir as issues já criadas: r tenta de novo`, ou o dos 500. Artefato atualizado: `spec.md` (texto e cenário "Releitura falha no segundo toque"); `tasks.md` (teste novo).
- [x] **[importante]** (spec.md, Parada no primeiro erro) Faltam cenários para a falha do rótulo e o corpo acima do limite; e se o painel fechar no meio? (lacunas, intenção, executabilidade)
  - Elephant: ganharam cenário e teste. Fechar ou recolher o painel não interrompe o lote, porque ele roda fora do desenho do painel. Isso ficou no texto do requisito, sem teste: o mundo de teste não fecha o painel no meio de um `gh`. A ligação local é uma atualização de estado na mesma sessão, que não falha sozinha. Artefato atualizado: `spec.md` (dois cenários e a frase do painel); `tasks.md` (dois testes novos).
- [x] **[importante]** (spec.md, Botão) Leitura em andamento e mais de 500 sem cenário; quem impede um segundo lote durante o primeiro? (as três lentes)
  - Elephant: o requisito foi separado em "Botão escondido sem conferir as ligações", com um cenário por causa. O segundo lote é barrado por uma trava no módulo (`isMaking`), e o botão some enquanto `progress` não está vazio. Artefato atualizado: `spec.md` (requisito novo com quatro cenários); `tasks.md` (três testes novos).
- [x] **[importante]** (tasks.md) Os testes que "já existem" estavam com o nome cortado, a contagem não batia e não havia critério de término. (intenção, executabilidade)
  - Elephant: o `tasks.md` agora tem uma tabela com cada cenário, o nome completo do teste (existente ou novo) e as afirmações exigidas. As tarefas dizem quando acabam. Artefato atualizado: `tasks.md`.
- [x] **[importante]** (spec.md, tasks.md) Quem confere que os textos exatos e o limite batem com o código? (intenção)
  - Elephant: a tarefa 2.1 confere cada texto com `grep` nos arquivos do painel, e o `CONFIRM_MS`. Artefato atualizado: `tasks.md` (2.1).
- [x] **[menor]** (spec.md, Teclas) O cenário do rodapé mostra `a`, `o`, `f` e `m`, sem `i`. É intencional? (as três lentes)
  - Elephant: sim. O rodapé tem a largura do painel e mostra as teclas que cabem; o cenário é o da spec principal, sem mudança, e o teste dele já existe. O `i` está garantido na ajuda, pelo cenário novo "i na ajuda". A frase "o rodapé e a ajuda MUST listar" vem da spec principal, e o rodapé cortado pela largura vale para todas as teclas, não só para o `i`. Mudar essa frase está fora do escopo desta change (INTENT).
- [x] **[menor]** (spec.md, MODIFIED) Quem confere que o requisito reescrito é fiel ao original? (lacunas, executabilidade)
  - Elephant: conferido com `diff` contra `openspec/specs/github-issues/spec.md`: a única diferença é a cláusula do `i`. Artefato atualizado: `proposal.md` (diz que o resto é palavra por palavra).
- [x] **[menor]** (spec.md, tasks.md) O progresso só aparecia na tarefa, sem cenário. (intenção, executabilidade)
  - Elephant: ganhou o cenário "Progresso". A tarefa diz como segurar o `gh` falso (`createGate`) e como fazê-lo passar a listar uma issue (`w.manualIssues`). Artefato atualizado: `spec.md`, `tasks.md`.
- [x] **[menor]** (tasks.md 2.1) O `REVIEW.md` não existia; onde se registra uma divergência? (as três lentes)
  - Elephant: é este arquivo, criado por esta revisão. A tarefa 2.2 diz o nome da seção a acrescentar e manda avisar a pessoa antes de seguir. Artefato atualizado: `tasks.md` (2.2).
