---
change: provider-ci
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-20

- [x] **[bloqueante]** (D1, tasks 1.1) O `tea` é quase todo `?`: o que é pronto se ele não ler Actions?
  - Elephant: perguntado à pessoa: a `api` do CLI fecha as lacunas (no Gitea, a API de Actions pelo `tea api`); sem `api`, o Gitea fica todo indisponível com motivo, e isso é aceito. A 1.1 termina com a tabela sem `?`, gravada antes da 2.2. Artefatos: `INTENT.md`, `design.md` D0 e D1, `tasks.md` 1.1, cenário "tea sem api".
- [x] **[bloqueante]** (Rodar de novo, GitLab) "Tudo de novo" no GitLab e o id acompanhado depois.
  - Elephant: `s` refaz os jobs falhos da mesma pipeline; `a` cria pipeline nova no mesmo commit, acompanhada pelo id devolvido; `s` some sem falhas. Artefato: spec, cenário "Tudo de novo no GitLab".
- [x] **[bloqueante]** (tasks 5.1) Cenários de tempo, arquivos e prompt sem forma de teste.
  - Elephant: `mock.clock` já existe nos testes; contagem de argv para "nenhuma consulta"; fixtures `sintetico-`. Artefatos: `design.md` D4, `tasks.md` 5.1.
- [x] **[importante]** (Disparar) Fonte dos inputs, validação, secretos, injeção, variables do GitLab.
  - Elephant: perguntado à pessoa: inputs do YAML na ref, com leitor mínimo e queda para campos livres; `choice`/`boolean` validados; argumentos sem shell; GitLab com campos livres para as variáveis da pipeline nova, que não são variables do projeto. "Inputs secretos" retirado (o GitHub não tem esse tipo). Artefatos: spec, `design.md` D3b, `INTENT.md` fora de escopo.
- [x] **[importante]** (Artefatos) Travessia de caminho, pasta parcial, tamanho, risco de commit.
  - Elephant: perguntado à pessoa: fora do repositório, em `~/Downloads/ci-artifacts/`; nomes reduzidos; `.parcial` renomeada no fim e apagada antes de tentar de novo; dois toques acima de 500 MB. Artefatos: spec (4 cenários), `design.md` D6.
- [x] **[importante]** (Log) Jobs não falhos, rodando, prazo, N exato, neutralização robusta, segredos.
  - Elephant: `v` vale para todo job terminado; rodando oferece o navegador; log lido inteiro com prazo de 60 s e mensagem própria; neutralização sem diferenciar maiúsculas e espaços; o log vai como o provedor o mascarou. Artefatos: spec "Log de um job" e "Mandar o log ao agente", `design.md` D5.
- [x] **[importante]** (Acompanhar) Quais runs, erros no meio, troca de branch, toast com atalho.
  - Elephant: todo run em andamento visto numa leitura é acompanhado; 3 erros seguidos ou run sumido soltam com toast; cada item guarda provedor, repositório e id; o toast cita "aba Git › CI", não o atalho. Artefato: spec, cenário "Login perdido no meio".
- [x] **[importante]** (Resumo no cabeçalho) Primeira leitura e resumo velho.
  - Elephant: lido uma vez ao abrir a aba Git em qualquer sub-aba; some quando o commit lido muda. Artefato: spec (2 cenários novos).
- [x] **[importante]** (Commit não enviado) Como achar o último commit enviado; sem upstream; HEAD destacado.
  - Elephant: requisito "Commit lido", com `merge-base` e os casos sem upstream e destacado. Artefatos: spec, `design.md` D2b.
- [x] **[importante]** (Cache) GitLab só apaga tudo; listar não existe.
  - Elephant: no GitLab, `c` oferece só apagar todas, sem lista; cenário próprio. Artefato: spec.
- [x] **[importante]** (depends_on) Contrato com a `git-providers`; "CI desativado" vs "commit sem runs".
  - Elephant: D0 lista o que é usado da `Forge`; o requisito define "sem CI configurado" e o diferencia de "commit sem runs". Artefatos: `design.md` D0, spec "CI nos provedores".
- [x] **[menor]** (teclas) Teclas indefinidas.
  - Elephant: mapa completo em D2, contexto próprio no `check-docs.mts`. Artefatos: `design.md` D2, `tasks.md` 3.2 e 4.4.
- [x] **[menor]** (Sub-aba CI) Vários runs do mesmo workflow; ordem de cancelado e pulado.
  - Elephant: o mais recente, com `+n`; ordem completa por estado. Artefato: spec.
- [x] **[menor]** (tasks 1.1, 6.1) Ambiente de teste e critério de pronto da 6.1.
  - Elephant: serviços públicos, pela pessoa; pronto quando cada item passou ou mostrou o "indisponível" previsto. Artefato: `tasks.md`.

## Rodada 2 · 2026-12-20

- [x] **[importante]** (spec "Rodar de novo") `s` no Gitea, se o provedor só refizer o run inteiro.
  - Elephant: `s` pode ser indisponível por provedor, com o motivo; `a` continua. Artefato: spec.
- [x] **[importante]** (Artefatos) `..foo`, e repositórios de mesmo nome em provedores diferentes.
  - Elephant: o host entra no caminho; cada parte vira um nome de pasta só; só nomes feitos só de pontos são recusados. Artefatos: spec, `design.md` D6.
- [x] **[importante]** (Acompanhar / D4) O que é relido com o painel escondido.
  - Elephant: só cada run acompanhado, pelo id; a lista não. Artefatos: spec, `design.md` D4.
- [x] **[importante]** (Resumo) Resumo inconsistente quando um run acompanhado termina.
  - Elephant: ao terminar um run do commit lido, uma leitura da lista do commit atualiza o resumo. Artefatos: spec, `design.md` D4.
- [x] **[menor]** (tasks 1.1) Critério vale para os três CLIs? Dependência dos repositórios de teste.
  - Elephant: as três colunas; a 1.1 pressupõe a `git-providers` aplicada e os repositórios dela. Artefato: `tasks.md` 1.1.
- [x] **[menor]** (Disparar) Caminho do workflow no Gitea; branch local diferente do remoto.
  - Elephant: o caminho é o que o provedor informa; o YAML é lido em `@{upstream}`, com aviso se o local difere. Artefatos: spec, `design.md` D3b.
