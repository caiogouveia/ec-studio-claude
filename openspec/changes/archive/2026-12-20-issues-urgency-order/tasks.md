## 1. Leitura e ordem

- [x] 1.1 `hooks/issues/manual-problems.ts`: exportar `urgencyOf(labels: readonly string[])`, que devolve a posição da urgência mais alta (0 a 3) ou 4 sem urgência, comparando com NFC e minúsculas a partir de `URGENCIES`. Teste unitário: `['Baixa','alta']` → 1; `['Me\u0301dia']` (NFD) → 2; `['Critica']` → 4; `[]` → 4.
- [x] 1.2 `hooks/issues/gh.ts`: `MAX_ISSUES = 1000`; `listIssues` pede `--limit 1001` (via `MAX_ISSUES + 1`) com os campos de hoje e tempo limite de 60 s; `parseIssueList` fica com as 1000 primeiras na ordem do `gh` e depois ordena por `urgencyOf`, `updatedAt` decrescente e número decrescente. Testes unitários de `parseIssueList`: 1001 itens → 1000 e `hasMore`; 1000 → 1000 sem `hasMore`; uma `Crítica` na posição 1001 da saída fica fora; empate de data ordenado pelo número.

## 2. Desenho

- [x] 2.1 `hooks/issues/pane.tsx`: títulos de grupo entre as linhas de `visible` (`Crítica · 2`, `sem urgência · 1`), sem chave de cursor, na cor da urgência; nenhum título quando nenhuma issue visível tem urgência.
- [x] 2.2 `hooks/issues/pane.tsx`: o aviso da lista cortada montado com `MAX_ISSUES` (`mostrando 1000 de mais de 1000 · o abrir no navegador`).

## 3. Testes

- [x] 3.1 Testes do mod em `mods/ec-studio/tests/spec.test.tsx`, com o `gh` respondido pelo mesmo simulador de processos que os testes da sub-aba Issues já usam (a resposta do `gh issue list` gerada no teste, com N issues), um teste com o nome de cada cenário da spec delta: Repositório com issues abertas, Mais de 1000 issues, Exatamente 1000 issues, Mais de 100 issues, Ordem pela urgência, Cursor pula os títulos, Dois rótulos de urgência, Filtro com grupos, Filtro só com issues sem urgência, Workbench na sub-aba Issues, Issue que não veio do manual. O teste de Mais de 1000 confere que a consulta pediu `--limit 1001`. Ajustar os testes que esperam o aviso com 100 ou a ordem só pela data.
- [x] 3.2 Em `mods/ec-studio`: `claude plugin test .` e `claude plugin validate .`. Na raiz do repositório: `node scripts/check-docs.mts`. Tudo passando.

## 4. Documentação e conferência

- [x] 4.1 `mods/ec-studio/README.md`: na sub-aba Issues, a ordem pela urgência, os títulos de grupo e o teto de 1000.
- [x] 4.2 Conferir no Claude Code, ao vivo, neste repositório (170 issues abertas em 2026-12-20; se o número mudou, vale o do `gh issue list`): todas listadas sem aviso de corte, as Críticas no topo, os títulos de grupo, `j`/`k` pulando os títulos, e o Workbench (`.`) com a mesma ordem. O desenho não pode travar o painel ao rolar.
