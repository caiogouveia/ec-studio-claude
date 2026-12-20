---
change: git-literal-pathspecs
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-20

- [x] **[importante]** (tasks.md 2.2 / spec.md) O teste "Comando com a opção" cobre só abrir a aba e pôr em stage; unstage, conflitos, diff, histórico, blame e a contagem de `repo.ts` ficam sem prova.
  - Elephant: o teste passa a chamar por `gitIn` cada função que recebe caminho e conferir o argv cru; a contagem de `repo.ts:195` é conferida no mundo. Artefatos: `tasks.md` 2.2, `design.md` D4, cenário reescrito em `spec.md`.
- [x] **[importante]** (design.md / INTENT) Nada verifica que nenhum comando com caminho roda fora de `git()`.
  - Elephant: busca feita na proposta (só `collect.ts` e `gh.ts`, sem caminhos) e agora também tarefa 1.2, com o resultado registrado no código. Artefato: `tasks.md` 1.2.
- [x] **[importante]** (tasks.md 2.3) O teste com git real roda comandos escritos à mão e não prova o argv do mod.
  - Elephant: o `claude plugin test` não roda processos de verdade; a ligação é o mesmo argv nos dois lados, fixado em 2.2 e rodado em 2.3, com comentário cruzado. Artefatos: `design.md` D3, `tasks.md` 2.2 e 2.3.
- [x] **[importante]** (spec.md) Falta cenário para descarte de arquivo rastreado com padrão no nome (`git restore`) e para os outros comandos citados.
  - Elephant: cenário novo "Descartar arquivo rastreado com colchetes no nome"; os demais comandos ficam no cenário "Comando com a opção", que agora os nomeia. Conferido no git real: `restore`, `log`, `blame` e `diff --no-index` agem só no nome exato. Artefatos: `spec.md`, `design.md` (Context).
- [x] **[importante]** (design.md D1) A opção quebra pathspecs mágicos (`:(exclude)`, `:/`) passados de propósito?
  - Elephant: nenhuma chamada em `hooks/` usa pathspec mágico (busca feita); a tarefa 1.2 repete a conferência. Artefato: `design.md` (Context), `tasks.md` 1.2.
- [x] **[importante]** (spec.md) Renomeações e cópias passam dois caminhos?
  - Elephant: não; `parseStatus` guarda só o destino de cada linha desde `discard-intent-to-add`, então cada ação recebe um caminho. Artefato: `design.md` (Context).
- [x] **[importante]** (proposal / design) `gitIn` leva a opção a outros módulos que podem usar glob de propósito.
  - Elephant: a busca cobriu todo `hooks/`, onde estão todos os usuários de `gitIn` (31 chamadas); nenhum usa padrão. Artefato: `proposal.md` (Impact).
- [x] **[menor]** (tasks.md / design) `.` e `diff --no-index` não têm teste.
  - Elephant: os dois entram na tarefa 2.3, com o git real; conferidos à mão no git 2.56.1. Artefato: `tasks.md` 2.3.
- [x] **[menor]** (tasks.md 2.1 / D2) O filtro do mundo mascara a opção nos testes antigos.
  - Elephant: proposital, para não reescrever cerca de 30 testes; a regressão fica pega pelo teste de D4, que cobre todas as funções com caminho. Artefato: `design.md` D4.
- [x] **[menor]** (spec.md) `]` aparece no requisito, `?` não tem cenário.
  - Elephant: `]` só tem sentido fechando `[`; `?` segue a mesma regra de glob que `*` e `[`, coberta pela opção única. Não procede criar cenário a mais.
- [x] **[menor]** (design.md Risks) A versão "1.8 (2013)" está sem fonte.
  - Elephant: retirada; o texto diz que a opção é antiga, que o mod não declara versão mínima e que foi conferida no git 2.56.1. Artefato: `design.md`.
- [x] **[menor]** (tasks.md 2.4, 3.1, 3.2) Critérios vagos: avisos do validate, texto do README, conferência ao vivo.
  - Elephant: 2.4 lista os 5 avisos; 3.1 traz o texto; 3.2 diz o repositório e o resultado esperado. Artefato: `tasks.md`.
- [x] **[menor]** (spec.md) "Qualquer comando git" contradiz a premissa sobre comandos fora de `git()`.
  - Elephant: o cenário agora diz "pela função `git()`". Artefato: `spec.md`.
