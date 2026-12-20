## Context

A sub-aba Issues lê as issues com `gh issue list --limit 101` (`listIssues`, `hooks/issues/gh.ts`), ordena pela `updatedAt` em `parseIssueList` e corta em `MAX_ISSUES` (100), marcando `hasMore`. O painel (`hooks/issues/pane.tsx`) desenha `visible`, as issues que passam no filtro, na ordem do estado; o cursor anda pelas chaves `issue:<n>` das linhas, e a issue do cursor (ou a primeira) ganha a linha de botões. A urgência só existe hoje nos problemas do manual (`URGENCIES` e `URGENCY_LABELS` em `hooks/issues/manual-problems.ts`) e nos rótulos que o mod põe nas issues criadas deles.

Medido neste repositório: `gh issue list --limit 1001 --json number,title,labels,updatedAt,url` (sem corpo) com 170 issues abertas devolveu 77 KB em 1,4 s, cerca de 450 bytes por issue. O `gh issue list` devolve as issues da criada mais recentemente para a mais antiga; o `parseIssueList` reordena pela atualização depois. Ou seja, o corte de hoje já é pela criação, embora a spec fale em "atualizadas mais recentemente".

## Goals / Non-Goals

**Goals:**
- Ler até 1000 issues abertas.
- Ordenar pela urgência do rótulo, com títulos de grupo, sem mudar como o cursor, o filtro e os botões funcionam.

**Non-Goals:**
- Paginação ou rolagem virtual; colapsar grupos; filtrar por urgência.
- Mudar os rótulos das issues ou a lista de problemas do manual.

## Decisions

**D1. Teto de 1000, cortando pela criação antes de ordenar.** `MAX_ISSUES` passa a 1000, e a consulta pede `--limit 1001`, com os mesmos campos de hoje (sem `body`), para saber se há mais; 1000 issues dão cerca de 450 KB. O `gh` pagina de 100 em 100; o tempo limite da chamada sobe de 30 s para 60 s, uma estimativa (10 páginas, a 1,4 s por 170 issues medidos), não uma medição. Passar do tempo ou falhar no meio da paginação é uma falha da consulta como qualquer outra: o estado fica `failed` com a lista anterior à mostra (`state.ts`, como hoje). O corte fica com as 1000 que o `gh` devolve primeiro, as criadas mais recentemente, e só depois a ordem da urgência é aplicada; a spec passa a dizer "criadas", que é o que acontece. Decisão consciente: acima de 1000 issues, uma Crítica antiga pode ficar fora, e o aviso leva ao navegador. Alternativas descartadas: `--search "sort:updated-desc"`, porque a busca do GitHub para em 1000 resultados e não daria para saber se há mais; uma consulta extra por rótulo de urgência, que multiplica as chamadas para um caso que o repositório real (170) não tem; ler sem teto, que deixaria o desenho e a memória sem limite.

**D2. Ordenação num lugar só, em `gh.ts`.** `parseIssueList` corta pela data e depois ordena de forma estável pela posição do grupo (`Crítica`=0 … `Baixa`=3, sem urgência=4), mantendo como critério dentro do grupo a `updatedAt` decrescente e, no empate, o número decrescente, para a ordem ser determinística. Variantes sem acento (`Critica`, `Media`) não contam como urgência: o mod cria os rótulos com acento, e aceitar variantes seria adivinhar. Uma função pura `urgencyOf(labels)` devolve a urgência mais alta entre os rótulos, comparando com `normalize('NFC').toLowerCase()`, a mesma comparação do `sameLabel` que o `ensureLabel` já usa. A lista de urgências vem de `URGENCIES`, em `manual-problems.ts`, para que rótulo criado e rótulo lido sejam a mesma coisa. O estado guarda a lista já ordenada, então o filtro, o cursor e o Workbench veem a mesma ordem sem mudança. O cursor já é a chave `issue:<n>`, então acompanha a issue se ela mudar de grupo numa releitura; se ela sumir, vale o que vale hoje (a primeira issue à mostra recebe os botões). Nenhuma ação do painel muda rótulos. A função `urgencyOf` fica em `manual-problems.ts` porque é lá que estão `URGENCIES` (`['Crítica', 'Alta', 'Média', 'Baixa']`, com acento) e `URGENCY_LABELS`, os rótulos que o mod cria; mover essas constantes para outro módulo é uma limpeza à parte.

**D3. Títulos de grupo só no desenho.** O painel percorre `visible` e, quando a urgência muda de uma issue para a seguinte, insere um `Text` com o título, em `TONE.dim` para a contagem e na cor da urgência para o nome (as mesmas cores de `SEV_COLOR` da lista de problemas); o nome `sem urgência` vai em `TONE.dim`. O título não tem chave `issue:`, então o cursor e o `g` não param nele. A contagem é a do grupo dentro de `visible`, para bater com o que está à mostra quando há filtro. Se nenhuma issue de `visible` tiver urgência, nenhum título é desenhado, e um grupo sem issues em `visible` não tem título. O Workbench desenha a lista com a mesma função do painel, então ganha os títulos sem código próprio.

**D4. Aviso da lista cortada com o número da constante.** O texto `mostrando 100 de mais de 100` passa a ser montado com `MAX_ISSUES`.

## Risks / Trade-offs

- [1000 linhas desenhadas a cada redesenho podem pesar] → o teto existe por isso; o repositório real tem 170. Se pesar, uma change futura trata a rolagem.
- [Uma issue nova de urgência Baixa deixa de aparecer no topo] → é a troca pedida; a data continua valendo dentro do grupo.
- [Rótulos com nome de urgência em repositórios que não usam o manual (ex.: um `Alta` com outro sentido)] → aceitos como urgência, porque é o mesmo nome; não há como distinguir sem ler a descrição do rótulo.

## Migration Plan

A ordem é aplicada na leitura e de novo no desenho (`inUrgencyOrder`), e o átomo das issues muda de forma (`issues-1` → `issues-2`): o `/reload-plugins` mantém o `$.state`, e uma lista guardada pela versão anterior (100 issues, pela data) seria desenhada fora de ordem até a próxima leitura.
