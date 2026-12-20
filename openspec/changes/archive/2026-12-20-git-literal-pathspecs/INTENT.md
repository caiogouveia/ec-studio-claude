---
change: git-literal-pathspecs
created: 2026-12-20
depends_on: []
issues: []
---

# Intent: caminhos literais em todo comando git do painel

## Pedido original

> sim, abre a change para os caminhos literais no git

Contexto: a atualização do módulo 03 do manual técnico apontou, como Crítica, que os comandos da aba Git passam o nome do arquivo como pathspec, onde `*`, `?` e `[...]` são padrões (`mods/ec-studio/hooks/git.ts`, linhas 217, 218, 422 e 424). Reproduzido: com `a1.txt` rastreado e editado, e `a[0-9].txt` marcado com `git add -N`, o `x` em `a[0-9].txt` roda `git rm -f -- 'a[0-9].txt'`, que apaga também `a1.txt`, com a edição. O `git rm -f` veio da change `discard-intent-to-add` (commit `f881ffb`, ainda não enviado), que tornou o problema antigo uma perda de dados.

## Problema

Um nome de arquivo com `*`, `?` ou `[` faz o git agir sobre outros arquivos: o stage põe vizinhos em stage, o unstage os tira, o descarte restaura ou apaga vizinhos, e o `git rm -f` do descarte de um arquivo de `git add -N` apaga do disco um arquivo rastreado com alterações não commitadas. A pessoa escolhe um arquivo na lista e perde outro, sem aviso.

## Objetivo

Todo comando git que o painel roda com o nome de um arquivo age só sobre esse arquivo, qualquer que seja o nome.

## Fora de escopo

- Os scripts Python das skills (`manual.py`, `qualidade.py`) e os scripts de release.
- Outros caracteres especiais de nome (quebra de linha, nomes que começam com `-`, já protegidos pelo `--`).
- Mudar o que cada ação faz com o arquivo certo.

## Critérios de sucesso

- No cenário da reprodução, `x` duas vezes em `a[0-9].txt` apaga só `a[0-9].txt`; `a1.txt` continua com a edição e no índice como estava.
- Stage, unstage, descarte, resolução de conflito, diff, histórico e blame de um arquivo com `*`, `?` ou `[` no nome agem só sobre ele.
- Um teste com o git de verdade prova o cenário da reprodução.

## Premissas e restrições

- Nenhuma ação do painel usa padrões de pathspec de propósito; `.` (todo o repositório) continua valendo como caminho literal.
- A correção vale para os comandos git que o mod roda pela função `git()` de `hooks/git.ts`; os poucos que rodam o git por fora não recebem caminhos de arquivo.
