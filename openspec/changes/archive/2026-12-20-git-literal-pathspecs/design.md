## Context

O mod roda o git por `git($, cwd, args)` (`hooks/git.ts:37`), que monta `['git', ...args]` e chama `$.process.run`; `gitIn($, root)` devolve um atalho dessa função para os outros módulos. As ações sobre um arquivo passam o caminho depois de `--`, o que protege nomes que começam com `-`, mas não desliga os padrões: para o git, um pathspec com `*`, `?` ou `[...]` é um glob. Chamadas com caminho em `hooks/git.ts`: diff (142, 143), stage e unstage (217, 218), conflitos (276, 278, 284, 287), descarte (422, 424, 425), histórico e blame (917, 924, 942); e a contagem de linhas dos não rastreados em `hooks/repo.ts:195`, que também passa por `git()`. Os comandos git rodados por fora dessa função (`hooks/project/collect.ts`, `hooks/issues/gh.ts`) não recebem caminhos de arquivo.

Reproduzido num repositório temporário: `git rm -f -- 'a[0-9].txt'` apaga `a[0-9].txt` e `a1.txt` (que tinha uma edição); `git --literal-pathspecs rm -f -- 'a[0-9].txt'` apaga só o primeiro. `git --literal-pathspecs diff --no-index --numstat -- /dev/null a1.txt` funciona como antes.

Conferido no git 2.56.1, com `--literal-pathspecs`: `restore --worktree`, `log`, `blame` e `diff --no-index --numstat -- /dev/null 'a[0-9].txt'` agem só sobre o arquivo de nome exato, e `add -- .` continua pondo tudo em stage. Nenhuma chamada em `hooks/` usa pathspec mágico (`:(…)`, `:/`, `:!`). Renomeações e cópias não pedem caso próprio: `parseStatus` guarda só o caminho de destino de cada linha (change `discard-intent-to-add`), então toda ação recebe um caminho só.

## Goals / Non-Goals

**Goals:**
- Nenhum comando do mod lê um nome de arquivo como padrão.

**Non-Goals:**
- Os scripts Python e de release; nomes com quebra de linha.

## Decisions

**D1. `--literal-pathspecs` na função `git()`, para todo comando.** Um lugar só cobre todas as chamadas de hoje e as que vierem, sem depender de cada chamada lembrar. A opção só muda pathspecs; padrões de refs (`for-each-ref refs/heads`, `show-ref refs/heads/x`) e `.` (todo o repositório) continuam como estão, e nenhuma ação usa glob de propósito (conferido por busca em `hooks/`). Alternativas descartadas: o prefixo `:(literal)` em cada caminho (fácil de esquecer numa chamada nova, e muda o caminho que aparece em mensagens de erro); a variável `GIT_LITERAL_PATHSPECS=1` no `env` do `$.process.run` (invisível no argv, então nenhum teste do mod conseguiria conferi-la, e o `env` substituiria o ambiente herdado se a API não o mesclar).

**D2. Os testes continuam comparando o argv das ações.** Os mundos de teste (`tests/world.tsx` e o de `tests/spec.test.tsx`) gravam em `w.ran` o argv sem o `--literal-pathspecs`, e as respostas simuladas casam com a linha sem ele, para os cerca de 30 testes que conferem `['git', 'restore', …]` e afins não mudarem. Um teste novo ("Comando com a opção") lê o argv cru do `process.run` e confere que todo comando git começa com `git --literal-pathspecs`.

**D3. Prova com o git de verdade, ligada ao argv do mod.** O `claude plugin test` não roda processos de verdade, então a prova vem em duas metades que usam o mesmo texto: os testes de 2.2 fixam o argv exato que o mod monta, e o `scripts/test-scripts.sh` roda esse mesmo argv no git real e confere que só o arquivo escolhido muda. Um comentário em cada lado aponta o outro. Se o argv do mod mudar, o teste de 2.2 falha primeiro.

**D4. Uma regressão na opção fica pega em um teste que cobre todas as funções com caminho.** O mundo de teste tira a opção do argv para os testes antigos (D2), mas o teste "Comando com a opção" chama cada função que recebe caminho por `gitIn` e confere o argv cru, sem esse filtro.

## Risks / Trade-offs

- [Algum comando que dependesse de glob] → nenhum hoje (busca em `hooks/`); um futuro que precise usa `:(glob)` explícito no próprio caminho.
- [Versões antigas do git sem a opção] → a opção existe no git há mais de uma década; o mod não declara versão mínima, e foi conferido no git 2.56.1. Um git sem a opção recusaria todo comando, o que se notaria no primeiro uso.

## Migration Plan

Sem dados nem estado a migrar. O commit `f881ffb` não foi enviado: a correção pode ir no mesmo push.
