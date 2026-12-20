## Why

A aba Git passa o nome do arquivo escolhido ao git como pathspec, onde `*`, `?` e `[...]` são padrões. Um arquivo chamado `a[0-9].txt` casa também com `a1.txt`: stage, unstage e descarte agem nos dois, e, desde o commit `f881ffb` (change `discard-intent-to-add`), o `x` num arquivo de `git add -N` roda `git rm -f`, que apaga do disco o vizinho rastreado com as alterações dele. Reproduzido com o git real. É perda de dados (Crítica no manual técnico, módulo 03), e o commit que a agravou ainda não foi enviado.

## What Changes

- Todo comando git que o mod roda pela função `git()` de `hooks/git.ts` passa a levar `--literal-pathspecs` logo depois de `git`. Com ele, o git lê cada caminho como o nome exato de um arquivo: stage, unstage, descarte, resolução de conflitos, diff, histórico, blame e as contagens da lista.
- Nenhuma mudança de comportamento para nomes comuns: sem `*`, `?` ou `[`, o comando faz o mesmo que hoje.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `git-workflow`: requisito novo, "Caminho de arquivo literal", que vale para toda ação da aba Git (e da aba Diffs, que usa a mesma função) sobre um arquivo.

## Impact

- `mods/ec-studio/hooks/git.ts`: a função `git()` (linha 37), única via dos comandos com caminho; `hooks/repo.ts:195` (contagem de não rastreados) e os outros módulos que usam `gitIn` recebem a opção por ela, sem mudança no próprio código.
- `mods/ec-studio/tests/world.tsx` e `tests/spec.test.tsx`: o registro dos comandos rodados (`w.ran`) tira o `--literal-pathspecs`, para os testes existentes continuarem comparando o argv de cada ação; um teste novo confere a opção no argv real.
- `scripts/test-scripts.sh`: o caso com o git de verdade da reprodução.
- `mods/ec-studio/README.md`: uma linha sobre nomes com caracteres de padrão.
