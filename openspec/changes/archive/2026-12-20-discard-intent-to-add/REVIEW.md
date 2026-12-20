---
change: discard-intent-to-add
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-20

- [x] **[importante]** (D1, tasks 1.1, spec) O que acontece quando o `git rm -f` (ou o `clean`) falha: o aviso `apagado` sai mesmo assim?
  - Elephant: não. A pane já passa o resultado por `fail`, que mostra o erro e só então deixa sair o aviso de sucesso; a lista é relida. Agora escrito: requisito, cenário "Falha ao apagar", D2, teste na 2.1.
- [x] **[importante]** (D4, tasks 2.1, 3.2) Os testes simulam o git; o defeito só aparece com o git real. Basta conferir o argv?
  - Elephant: não basta. O `scripts/test-scripts.sh` ganha casos com o git de verdade num repositório temporário (tarefa 2.3): o `restore` num ` A` zera o arquivo; o `git rm -f` num ` A` e num ` R` apaga e tira a entrada; o stage de outro arquivo não muda. Artefatos: D4, tasks.
- [x] **[importante]** (D2, spec) Outros status que também zeram o arquivo ou que podem cair na regra: ` A` com a árvore vazia ou apagada, `AM`, `AD`, pastas, symlinks, renomeações, conflitos.
  - Elephant: conferido com o git real (registrado no Context do design). Achado um caso com o mesmo defeito: ` R`, um `git add -N` que o git lê como renomeação de um arquivo apagado; o `restore` também o zera, e o `parseStatus` leria o caminho de origem como um registro à parte. Ele entra na change (spec, D2, tarefas 1.1 e 2.1). Uma pasta marcada com `-N` lista um ` A` por arquivo; um symlink sai inteiro com `git rm -f` (o alvo não é tocado); `-N` seguido de `git add` vira `AM` e segue o `restore`; `-N` de arquivo depois apagado vira ` D`, sem conteúdo a perder; conflitos têm `x` diferente de espaço e não são "novos".
- [x] **[importante]** (INTENT, spec) "O índice dos outros arquivos não muda" não tem verificação no caso ` A`.
  - Elephant: o caso com o git real confere o `git diff --cached` de um arquivo em stage antes e depois do `git rm -f` (tarefa 2.3; D4).
- [x] **[menor]** (spec, D2, tasks 1.2) O rodapé tem rótulo próprio, sem cenário.
  - Elephant: o requisito agora diz o texto do rodapé (`apagar`/`descartar` e, armado, `… ? x de novo`), e o cenário "Confirmação de um arquivo novo" o confere.
- [x] **[menor]** (spec, tasks 2.1) O `??` apagado com aviso `apagado` não tem cenário; qual era o rótulo de hoje?
  - Elephant: hoje o `??` diz `descartar? x de novo` antes e `apagado` depois; só o rótulo muda. Cenário "Não rastreado apagado" novo; D2 diz o texto de hoje.
- [x] **[menor]** (proposal, tasks 2.2) Onde fica o teste de `isNewFile`?
  - Elephant: em `tests/modal.test.tsx`, junto dos testes da aba Git; o proposal deixou de citar um teste em `git.ts`.
- [x] **[menor]** (tasks 2.3) Qual é a linha de base dos avisos do `validate`?
  - Elephant: o do ícone e os de tipo de `tests/git-more.test.tsx`, que já existem; escrito na tarefa 2.4.

## Conferência ao vivo · 2026-12-20

- [x] **[importante]** (tarefa de conferência ao vivo) Conferido pelo usuário no Claude Code.
  - Elephant: tudo funcionou como a spec descreve.
