## Why

A issue #3 (Crítica) mostra perda de dados na aba Git: o `x` num arquivo marcado com `git add -N` (status ` A`) roda `git restore --worktree`, que copia para a árvore a entrada vazia do índice. O arquivo fica com 0 byte, o conteúdo, que não está em commit nem no índice, se perde, e a lista continua mostrando o arquivo como se nada tivesse acontecido.

## What Changes

- O `x` num arquivo ` A` passa a apagá-lo e a tirar a entrada do índice (`git rm -f -- <arquivo>`), como o `x` num `??` já apaga. O mesmo vale para ` R`, um `git add -N` que o git lê como renomeação, que hoje também é zerado.
- A lista da aba Git lê certo o status ` R`, que hoje faria o caminho de origem virar uma linha à parte.
- A confirmação dos arquivos novos (` A` e `??`) passa a dizer `apagar? x de novo`, e o aviso depois diz `<arquivo> apagado`. Nos demais, continua `descartar? x de novo` e `voltou ao índice`.
- Os outros descartes (`M`, `D`, `AM` e afins) não mudam: `git restore --worktree`, sem tocar no índice.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `git-workflow`: o requisito "Descartar alteração" ganha o caso do arquivo de `git add -N` e o rótulo dos arquivos novos.

## Impact

- `mods/ec-studio/hooks/git.ts`: `discardChange` (linha 408), a função `isNewFile` e o `parseStatus` (caminho de origem de ` R`).
- `mods/ec-studio/hooks/pane/git.tsx`: rótulo da confirmação e texto do aviso.
- `mods/ec-studio/tests/modal.test.tsx`: o teste do descarte, os cenários novos e o teste unitário de `isNewFile`.
- `scripts/test-scripts.sh`: casos com o git de verdade.
- `mods/ec-studio/README.md`: a linha do `x` na aba Git.
