## Context

`discardChange` (`hooks/git.ts:408`) escolhe entre dois comandos pelo status de porcelana v1: `x === '?'` roda `git clean -f -- <arquivo>`; qualquer outro roda `git restore --worktree -- <arquivo>`, que copia o índice para a árvore. Um arquivo de `git add -N` tem `x = ' '` e `y = 'A'`, e a entrada dele no índice é o blob vazio com a marca intent-to-add. Reproduzido num repositório temporário: depois do `restore`, `wc -c novo.txt` dá 0, e o status continua ` A`.

Também reproduzido: um arquivo de `git add -N` que o git reconhece como a renomeação de um rastreado apagado da árvore aparece como ` R antigo -> novo` (o `R` na coluna da árvore), e o `restore` o zera do mesmo jeito. E o `parseStatus` só lê o caminho de origem que segue um registro com `-z` quando `x` é `R` ou `C`; com o `R` em `y`, o caminho de origem seria lido como um registro novo.

Outros estados conferidos: `git add -N` seguido de `git add` vira `AM` (conteúdo real em stage); `git add -N` de uma pasta lista um ` A` por arquivo; `git add -N` de um arquivo depois apagado da árvore vira ` D`, que o `restore` devolve como o índice o tem (vazio), sem perder conteúdo, pois não há mais nenhum; conflitos (`AA`, `UU`…) têm `x` diferente de espaço. Os demais registros no índice não mudam com `git rm -f -- <arquivo>`.

A pane (`hooks/pane/git.tsx`) só oferece o `x` em arquivos da lista fora do stage, arma a confirmação `discard:<arquivo>` e, no fim, avisa `apagado` quando `x === '?'` ou `voltou ao índice` nos demais.

## Goals / Non-Goals

**Goals:**
- O `x` num ` A` apaga o arquivo e a entrada do índice, sem zerá-lo.
- A confirmação e o aviso deixam claro quando o arquivo vai ser apagado.

**Non-Goals:**
- Lixeira ou desfazer; outros usos de `git add -N`.

## Decisions

**D1. `git rm -f -- <arquivo>` para ` A`.** Testado: num arquivo de `git add -N`, `git rm -f` tira a entrada do índice e apaga o arquivo, e o status fica limpo; os outros arquivos do índice não mudam. O `-f` é preciso porque a árvore difere do índice. O `--` protege nomes que começam com `-`. Alternativas descartadas: `git rm --cached` seguido de `git clean -f` (duas chamadas, e uma falha no meio deixa o arquivo solto como `??`, o que pelo menos não perde dado, mas complica o aviso); apagar pelo `$.fs` e depois `git rm --cached` (o mod usa o git para isso no `??`, e a mesma via fica coerente).

**D2. "Arquivo novo" numa função só.** `isNewFile(change)` em `git.ts` devolve verdadeiro para `x === '?'`, ou para `x === ' '` com `y` igual a `A` ou `R` (intent-to-add, renomeado ou não). `parseStatus` passa a pular o caminho de origem também quando `y` é `R` ou `C`. `discardChange` usa `git clean -f` no `??`, `git rm -f` no ` A`/` R` e `git restore --worktree` nos demais. A pane usa `isNewFile` para o rótulo (`apagar`/`apagar? x de novo` ou `descartar`/`descartar? x de novo`), tanto na linha do arquivo quanto na tecla do rodapé, e para o aviso (`apagado` ou `voltou ao índice`). Hoje o `??` já diz `apagado` depois, mas `descartar? x de novo` antes: só o rótulo muda para ele. Uma falha do git segue o caminho de hoje (`fail`): o erro aparece, o aviso de sucesso não, e a lista é relida. `AM` (`x = 'A'`) não é novo para o descarte: tem conteúdo em stage, e o `restore` o devolve a esse conteúdo, como hoje.

**D3. Sem rede de segurança além dos dois toques.** Apagar um arquivo novo já é o que o `??` faz; a confirmação passa a dizer `apagar`, que é o que vai acontecer.

**D4. Prova com o git de verdade.** Os testes do mod simulam o git e conferem o argv. O defeito só aparece com o git real, então o `scripts/test-scripts.sh` ganha casos num repositório temporário que rodam os mesmos comandos que o mod roda: o `git restore --worktree` num ` A` deixa 0 byte (o defeito); o `git rm -f --` num ` A` e num ` R` apaga o arquivo, tira a entrada do índice e não muda o que outro arquivo tem em stage.

## Risks / Trade-offs

- [Alguém esperava que `x` num ` A` só desfizesse o `-N`] → decisão do usuário: apagar, como no não rastreado; o rótulo `apagar? x de novo` avisa antes do segundo toque.
- [Status ` A` vindo de outra situação que não `git add -N`] → no porcelana v1, `y = 'A'` com `x = ' '` só aparece para intent-to-add; se aparecer outra coisa, o arquivo ainda é novo para o git, e apagá-lo segue a mesma regra.

## Migration Plan

Sem dados nem estado a migrar.
