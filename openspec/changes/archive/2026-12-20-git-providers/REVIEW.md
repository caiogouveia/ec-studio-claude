---
change: git-providers
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-20

- [x] **[bloqueante]** (tasks 1.1, 6.1) Quem cria os repositórios de teste, e qual o critério de pronto sem GitLab próprio?
  - Elephant: perguntado à pessoa: serviços públicos (gitlab.com, gitea.com, Codeberg), criados por ela; GitLab próprio só se houver, coberto pelos testes de detecção. Artefatos: `INTENT.md`, `tasks.md` 1.1 e 6.1.
- [x] **[bloqueante]** (design D1, tasks 1.1) Argv e JSON do `glab`/`tea` não conferidos; o que acontece se o `tea` não tiver um comando?
  - Elephant: perguntado à pessoa: o painel usa a `api` do próprio CLI; se nem isso houver para algo de issues, a implementação para e volta à pessoa antes da 2.4. A 1.1 tem critério de pronto (tabela sem "a conferir"). Artefatos: `design.md` D0, `tasks.md` 1.1, spec "Equivalência nos provedores".
- [x] **[bloqueante]** (spec "Equivalência") Sem busca por título, o lote pode duplicar issues.
  - Elephant: sem busca (nem pela `api`), o painel não cria issues de problemas nem em lote naquele provedor. Artefato: spec, cenário "Sem busca não cria em lote".
- [x] **[bloqueante]** (tasks 5.1) De onde vêm as respostas dos cenários impossíveis de gravar?
  - Elephant: fixtures montadas no formato real, com prefixo `sintetico-`; espera pelo `mock.clock`. Artefato: `tasks.md` 5.1.
- [x] **[importante]** (tasks 3.2, specs) Teclas indefinidas para tipo do host e remoto.
  - Elephant: `p` reabre a pergunta do tipo (lista com `j`/`k`/`l`), `m` escolhe o remoto; sem conflito com `a c e f i l n o x`. Artefatos: spec, `tasks.md` 3.2.
- [x] **[importante]** (D2) Como casar o host do remoto com os logins; como apontar o CLI para o host e o login certos?
  - Elephant: normalização e apontamento (`glab -R <url>`, `tea --login`) descritos; login em outro host não conta. Artefatos: `design.md` D2, cenário "Login em outro host".
- [x] **[importante]** (D3, cenário "Host em dois CLIs") Sugestão "da última vez" contradiz a escolha por projeto; qual a chave do projeto?
  - Elephant: sugestão retirada; a chave é a pasta do repositório principal, dividida pelas worktrees. Artefatos: spec, `design.md` D3.
- [x] **[importante]** (D7, spec Publicação) Regra em Bash pode divergir da do painel; qual remoto; host desconhecido; tag anterior; release existente.
  - Elephant: release sempre no `origin`; `EC_FORGE` para host desconhecido; tag anterior pela ordem de versão já usada no script; release existente vira aviso; `hosts.tsv` comum aos dois testes. Artefatos: `design.md` D7, `tasks.md` 2.5 e 4.2.
- [x] **[importante]** (D4, Estados sem acesso) Classificação de erros por CLI sem fixtures de erro.
  - Elephant: a 1.1 grava saídas de erro; D9 descreve a classificação; certificado não confiável cai em falha de rede/API. Artefatos: `design.md` D9, `tasks.md` 1.1.
- [x] **[importante]** (INTENT critério 3) Nenhum cenário para a change ligada a issue fora do GitHub; a marca HTML no corpo não é conferida.
  - Elephant: cenário "Change ligada a issue do GitLab"; a 1.1 confere a marca em cada provedor. Artefatos: spec, `tasks.md` 1.1.
- [x] **[importante]** (títulos dos requisitos) Nomes ainda citam GitHub e `gh`.
  - Elephant: mantidos de propósito, porque o MODIFIED casa pelo nome; o corpo fala do provedor. Artefato: `design.md` D8.
- [x] **[menor]** (Fonte das issues) Teto de página do `glab`/`tea` para 1001.
  - Elephant: paginação descrita em D10; a 1.1 confere. Artefato: `design.md` D10.
- [x] **[menor]** (tasks 2.2, 3.1) Testes do shape `issues-2` e descarte do estado guardado.
  - Elephant: cenário "Estado guardado da versão anterior"; a 5.1 diz que só os testes do shape mudam. Artefatos: spec, `tasks.md` 5.1.
- [x] **[menor]** (proposta/design) Linhas citadas envelhecem.
  - Elephant: são o ponto de partida da implementação; não procede trocar por outra referência.

## Rodada 2 · 2026-12-20

- [x] **[importante]** (D0 x 2.4 x "Operação sem suporte") Pausa ou "indisponível" quando falta comando e `api`?
  - Elephant: as duas, em momentos diferentes: pausa de projeto se o `tea` atual conferido na 1.1 não alcança algo de issues; "indisponível" em execução para um `tea` mais antigo na máquina de alguém. Artefato: `design.md` D0.
- [x] **[importante]** (Publicação) `EC_FORGE` e host com login nos dois CLIs fora do spec.
  - Elephant: regra no requisito, com cenários "Host desconhecido" e "Host próprio com EC_FORGE". Artefato: `specs/studio-distribution/spec.md`.
- [x] **[importante]** (Publicação) Sem cenário para release já existente.
  - Elephant: cenário "Release já existente". Artefato: `specs/studio-distribution/spec.md`.
- [x] **[importante]** ("Remoto das issues") Como saber o provedor dos outros remotos para mostrar `m`?
  - Elephant: `m` aparece sempre que há mais de um remoto (inclui `origin` e `upstream` no mesmo host); o provedor é detectado só depois da escolha. Artefato: spec.
- [x] **[importante]** (D10) Ordem das listas do `glab` e do `tea` para o corte em 1000.
  - Elephant: ordem pedida explicitamente em cada CLI, conferida na 1.1. Artefatos: `design.md` D10, `tasks.md` 1.1.
- [x] **[menor]** (D2) Resposta guardada x login do CLI.
  - Elephant: a resposta guardada vence sempre. Artefatos: `design.md` D2, spec "Provedor do repositório".
- [x] **[menor]** (INTENT) GitHub Enterprise.
  - Elephant: fora de escopo, declarado. Artefato: `INTENT.md`.
