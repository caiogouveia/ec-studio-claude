---
change: manual-problems-urgency-labels
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-20

Três goldfish (intenção, lacunas e riscos, executabilidade). 20 perguntas, 11 depois de juntar as duplicadas. Nenhuma bloqueante.

- [x] **[importante]** (spec.md, Rótulo de urgência) A comparação "sem a forma Unicode dos acentos" não tinha cenário nem teste. (lacunas, executabilidade)
  - Elephant: `ensureLabel` compara com `normalize('NFC')` e `toLowerCase()`. Artefato atualizado: `spec.md` (cenário "Rótulo de urgência com os acentos decompostos"); `tasks.md` (teste novo com `normalize('NFD')`).
- [x] **[importante]** (spec.md, Criação do lote) O que acontece quando o rótulo de uma urgência falha no meio de um lote? (as três lentes)
  - Elephant: os rótulos são conferidos um de cada vez, na hora de cada issue. A falha vira a parada no primeiro erro (`parou em <k> de <n>: gh: …`), e as issues já criadas continuam ligadas. Artefato atualizado: `spec.md` (texto do requisito e cenário "Rótulo de urgência falha no meio do lote"); `tasks.md` (o `gh` falso ganha `labelFailsFor` e um teste novo).
- [x] **[importante]** (spec.md, Rótulo manual-tecnico) A ordem `manual-tecnico` antes da urgência não tinha cenário. (intenção)
  - Elephant: cenário "Ordem dos rótulos", coberto por uma afirmação nova no teste `Issue criada com o rótulo…`. Artefato atualizado: `spec.md`, `tasks.md`.
- [x] **[importante]** (spec.md) A cor e a descrição do `manual-tecnico` não estavam na spec, mas eram afirmadas no teste. (intenção)
  - Elephant: entram no requisito "Rótulo manual-tecnico" (`5319E7`, `Problema do manual técnico`), como na 0.6.x. Artefato atualizado: `spec.md`, `proposal.md`.
- [x] **[importante]** (spec.md) A regra de reconferir depois de uma falha estava em dois requisitos, com palavras diferentes. (intenção, lacunas)
  - Elephant: ela fica só em "Rótulo manual-tecnico", que diz que se confere de novo os rótulos da issue, `manual-tecnico` e o da urgência. "Rótulo de urgência" só remete a ele. Artefato atualizado: `spec.md`.
- [x] **[importante]** (tasks.md) Afirmações dos testes que o cenário não dizia: um `gh label create Crítica` em "outra caixa", e "um só create" sem apoio no cenário. (intenção, executabilidade)
  - Elephant: o teste de "Rótulo com outra caixa" do `manual-tecnico` afirma só o que o cenário diz. O cenário "Rótulo de urgência inexistente" passou a dizer "só o rótulo `Crítica` é criado". Artefato atualizado: `spec.md`, `tasks.md`.
- [x] **[importante]** (tasks.md) "`gh label list` sobe 2" não prova que os dois rótulos foram conferidos. (executabilidade)
  - Elephant: a afirmação agora exige que as duas buscas sejam `manual-tecnico` e `Crítica`, nessa ordem. Artefato atualizado: `tasks.md` (1.1).
- [x] **[importante]** (spec.md, Rótulo de urgência) E uma urgência fora das quatro, ou um rótulo existente com outra cor? (lacunas)
  - Elephant: a lista só lê as quatro urgências do manual (`problemsOf` percorre `URGENCIES`), então não há outra. Um rótulo existente nunca é alterado, mesmo com outra cor ou descrição: o painel não usa `--force`. As duas coisas ficaram escritas no requisito. Artefato atualizado: `spec.md`.
- [x] **[importante]** (proposal.md, tasks.md) Quem confere que os MODIFIED são fiéis à spec principal, e que o cache de sessão existe no código? (as três lentes)
  - Elephant: conferido com `diff` ao escrever esta revisão: as únicas diferenças são as listadas na proposta. A tarefa 2.2 repete o `diff`, e a 2.1 confere `labelled` e a limpeza dos dois rótulos na falha. Artefato atualizado: `proposal.md`, `tasks.md`.
- [x] **[menor]** (spec.md, Lote sem filtro) Os 8 problemas cobrem as quatro urgências? (intenção)
  - Elephant: sim, dois de cada, na ordem Crítica, Alta, Média, Baixa (`MODULES` no teste). Artefato atualizado: `tasks.md` (cabeçalho da seção 1).
- [x] **[menor]** (tasks.md) O `REVIEW.md` não existia; quem decide se um teste novo que falha é defeito do código ou da spec? E o arquivamento? (as três lentes)
  - Elephant: este arquivo é o `REVIEW.md`. A tarefa 2.3 manda registrar e avisar a pessoa, que decide. Arquivar e levar o delta à spec principal é o passo de arquivamento do OpenSpec, depois das tarefas, como nas outras changes. A 2.4 diz o que cada comando mostra quando passa. Artefato atualizado: `tasks.md`.
