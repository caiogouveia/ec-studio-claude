---
change: discard-intent-to-add
created: 2026-12-20
depends_on: []
issues: [3]
---

# Intent: descartar um arquivo de `git add -N` sem zerá-lo

## Pedido original

> Crie uma change para a issue #3 do GitHub (https://github.com/eusener/ec-studio-claude/issues/3): Descartar um arquivo marcado com git add -N (status A) o deixa com 0 byte.
> Grave `issues: [3]` no INTENT.md.

Issue #3 (urgência Crítica, módulo 03 · Git, evidência `mods/ec-studio/hooks/git.ts:408`): "Descartar um arquivo marcado com git add -N (status  A) o deixa com 0 byte".

Decisão do usuário, na entrevista: o `x` num arquivo de `git add -N` apaga o arquivo, como num não rastreado.

## Problema

Na aba Git, o `x` (descartar, dois toques) roda `git restore --worktree` em todo arquivo fora do stage que não seja `??`. Um arquivo marcado com `git add -N` aparece como ` A`, e a entrada dele no índice é vazia: o `restore` copia esse vazio para a árvore, e o arquivo fica com 0 byte. O conteúdo, que não está em nenhum commit nem no índice, se perde, e o arquivo continua listado como ` A`, sem nenhum aviso de que foi zerado. Quem usa `git add -N` para ver um arquivo novo no `git diff` perde o trabalho tentando "descartar".

## Objetivo

O `x` num arquivo ` A` faz o que a pessoa espera de descartar um arquivo novo: o apaga e tira a marca do índice, nunca deixa um arquivo de 0 byte.

## Fora de escopo

- Mudar o descarte de arquivos modificados, apagados ou em stage (`M`, `D`, `AM`…).
- Desfazer um descarte (lixeira, backup).
- Outras ações sobre `git add -N` (stage, diff, commit).

## Critérios de sucesso

- Com `novo.txt` marcado com `git add -N`, `x` duas vezes apaga `novo.txt` e o tira da lista; `git status` não o mostra mais.
- Nenhum caminho do `x` deixa um arquivo com 0 byte que antes tinha conteúdo.
- O rótulo da confirmação diz `apagar? x de novo` nos arquivos novos (` A` e `??`), e o aviso depois diz `apagado`.
- Os outros descartes continuam como hoje, e o índice dos outros arquivos não muda.

## Premissas e restrições

- Os status ` A` e ` R` (`R` na coluna da árvore) só aparecem para entradas de `git add -N`; `A ` e `AM` são arquivos em stage de verdade e seguem como hoje. ` R` entrou depois da revisão: tem o mesmo defeito.
- O rótulo `apagar? x de novo` vale também para `??`, que já é apagado hoje: os dois são arquivo novo, e a pessoa escolheu tratá-los igual.
