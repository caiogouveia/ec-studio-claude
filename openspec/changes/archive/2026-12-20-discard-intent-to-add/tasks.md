## 1. Código

- [x] 1.1 `hooks/git.ts`: exportar `isNewFile(change)` (`x === '?'`, ou `x === ' '` e `y` em `A`/`R`); `discardChange` roda `git clean -f -- <arquivo>` no `??`, `git rm -f -- <arquivo>` no ` A`/` R` e `git restore --worktree -- <arquivo>` nos demais; `parseStatus` pula o caminho de origem quando `x` ou `y` é `R`/`C`.
- [x] 1.2 `hooks/pane/git.tsx`: com `isNewFile`, a tecla `x` do rodapé diz `apagar` ou `descartar`; armada, a linha e o rodapé dizem `apagar? x de novo` ou `descartar? x de novo`; o aviso de sucesso diz `<arquivo> apagado` ou `<arquivo> voltou ao índice`, e uma falha segue o `fail` de hoje.

## 2. Testes

- [x] 2.1 `tests/modal.test.tsx`, um teste com o nome de cada cenário: Descarte confirmado (` M` → `restore --worktree`, rodapé `descartar`), Arquivo marcado com git add -N (` A` → `['git', 'rm', '-f', '--', 'novo.txt']`, nenhum `restore`, aviso `novo.txt apagado`), Confirmação de um arquivo novo (` A` e `??`: rodapé `apagar`, depois `apagar? x de novo` na linha e na tecla `key-discard`, nada rodado), Não rastreado apagado (`clean -f`, aviso `solto.txt apagado`), Renomeação marcada com git add -N (status `-z` com ` R novo.txt\0antigo.txt` → as linhas `tree:novo.txt` e nenhuma `tree:antigo.txt` vinda do caminho de origem; `x` duas vezes → `rm -f -- novo.txt`), Falha ao apagar (`git rm` com saída 1 → o erro aparece, nenhum aviso `apagado`), Arquivo adicionado e depois modificado (`AM` → `restore --worktree`, nenhum `rm`, nenhum `--staged`).
- [x] 2.2 Em `tests/modal.test.tsx`, teste unitário de `isNewFile`: `??`, ` A` e ` R` verdadeiros; `A `, `AM`, `AA`, `UU`, ` M`, `M `, ` D`, `R ` falsos.
- [x] 2.3 `scripts/test-scripts.sh`, num repositório temporário (D4): `restore --worktree` num ` A` deixa 0 byte; `git rm -f --` num ` A` apaga o arquivo e a entrada; num ` R`, apaga o novo e deixa o antigo como ` D`; um arquivo em stage (`A `) continua igual no `git diff --cached` depois.
- [x] 2.4 Em `mods/ec-studio`: `claude plugin test .` passa; `claude plugin validate .` passa, com os mesmos avisos de antes da change (o do ícone e os de tipo em `tests/git-more.test.tsx`). Na raiz: `node scripts/check-docs.mts` e `bash scripts/test-scripts.sh`.

## 3. Documentação e conferência

- [x] 3.1 `mods/ec-studio/README.md`: a linha do `x` na aba Git cita o arquivo de `git add -N`, apagado como o não rastreado, e o rótulo `apagar? x de novo`.
- [x] 3.2 Conferir no Claude Code, ao vivo, num repositório de teste: `printf 'x\n' > novo.txt && git add -N novo.txt`, abrir a aba Git, `x` uma vez mostra `apagar? x de novo`, a segunda apaga `novo.txt` e ele some da lista; `git status` limpo.
