## 1. Código

- [x] 1.1 `hooks/git.ts`: a função `git()` monta `['git', '--literal-pathspecs', ...args]`, com um comentário citando esta change.
- [x] 1.2 Conferir por busca que nenhum código de `mods/ec-studio/hooks` roda `git` com um caminho de arquivo fora de `git()`/`gitIn()` (`grep -rn "\['git'" mods/ec-studio/hooks`: só `project/collect.ts` e `issues/gh.ts`, sem caminhos) e que nenhuma chamada usa pathspec mágico (`:(`, `:/`, `:!`). Registrar o resultado no comentário da 1.1.

## 2. Testes

- [x] 2.1 `tests/world.tsx` e o mundo de `tests/spec.test.tsx`: o `process.run` simulado tira o `--literal-pathspecs` (quando vem logo depois de `git`) antes de gravar em `w.ran` e de casar as respostas, e guarda o argv cru em `w.rawRan`.
- [x] 2.2 `tests/modal.test.tsx`, um teste com o nome de cada cenário:
  - Comando com a opção: um `$` mínimo que só grava o argv de `process.run` passa por `gitIn($, '/r')` para cada função que recebe caminho (`stage`, `unstage`, `discardChange` com `??`, ` A` e ` M`, as de conflito `nosso`/`deles`/`resolvido`, `readDiff`, `fileHistory`, `fileBlame`); todo argv gravado começa com `['git', '--literal-pathspecs']`. A contagem de `hooks/repo.ts:195` é conferida no argv cru do mundo, ao abrir a aba Git com um arquivo não rastreado.
  - Descartar arquivo com colchetes no nome: ` A a[0-9].txt` → argv cru `['git', '--literal-pathspecs', 'rm', '-f', '--', 'a[0-9].txt']`.
  - Descartar arquivo rastreado com colchetes no nome: ` M a[0-9].txt` → `['git', '--literal-pathspecs', 'restore', '--worktree', '--', 'a[0-9].txt']`.
  - Stage de arquivo com asterisco no nome: `['git', '--literal-pathspecs', 'add', '--', 'x*.ts']`.
- [x] 2.3 `scripts/test-scripts.sh`, com o git de verdade, rodando exatamente os argv que a 2.2 fixa (o mesmo texto, com um comentário apontando o teste de 2.2): descarte de `a[0-9].txt` de `git add -N` com `a1.txt` editado; descarte de `a[0-9].txt` rastreado com `a1.txt` editado; stage de `x*.ts` com `xy.ts` modificado; `add -- .` ainda põe tudo em stage; `diff --no-index --numstat -- /dev/null 'a[0-9].txt'` conta as linhas. Em cada um, só o arquivo escolhido muda, no disco e no `git status --porcelain`. Os casos do descarte já existentes passam a rodar os comandos com `--literal-pathspecs`, como o mod.
- [x] 2.4 Em `mods/ec-studio`: `claude plugin test .` passa; `claude plugin validate .` só com os 5 avisos de antes (o ícone ausente e 4 de tipo em `tests/git-more.test.tsx`). Na raiz: `bash scripts/test-scripts.sh` e `node scripts/check-docs.mts`.

## 3. Documentação e conferência

- [x] 3.1 `mods/ec-studio/README.md`, no item "Descartar" da aba Git: "Nomes com `*`, `?` ou `[` valem como o nome exato: a ação nunca alcança outro arquivo." (o `check-docs.mts` não confere esse texto).
- [x] 3.2 Conferir no Claude Code, ao vivo, com a pessoa: num repositório temporário montado como na reprodução, `x` duas vezes em `a[0-9].txt` apaga só ele, e `git status` mostra ` M a1.txt` depois.
