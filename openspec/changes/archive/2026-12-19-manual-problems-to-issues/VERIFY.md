# Verificação: manual-problems-to-issues

## Verificação automática (5.1 a 5.3)

Em 2026-12-19:

| Verificação | Resultado |
|---|---|
| `claude plugin test mods/ec-studio` | 290 passaram e 0 falharam. São 27 testes novos em `tests/spec.test.tsx`: as funções puras, a leitura das ligações, a lista, o rascunho, a publicação, os bloqueios e o atraso da busca do GitHub |
| `claude plugin validate mods/ec-studio` | passou, com o aviso de sempre da linha de instalação do README |
| `node scripts/check-docs.mts` | `docs match tabs.ts (7 chords, 37 keys)` |
| `openspec validate manual-problems-to-issues` | válida, com dois avisos de requisito longo |

## Sessão real (5.4)

Ambiente:
- Claude Code 2.1.352 num tmux de 200 × 50;
- o mod carregado por `claude --plugin-dir mods/ec-studio`, com o `ec-studio@ec-studio` instalado desligado (`--settings`);
- um projeto de teste em `$CLAUDE_JOB_DIR/tmp/e2e/app` com um manual pequeno: o problema Alta `Entrada sem validação aceita qualquer texto` nos módulos 01 e 02, e um Baixa no 01;
- o repositório privado novo `eusener/ec-studio-teste-manual`, criado para isto (nunca o `eusener/ec-studio-claude`), sem o rótulo `manual-tecnico` no começo;
- um `xdg-open` falso no PATH, que só registrava o pedido.

| Caminho | Passos | Visto | Resultado |
|---|---|---|---|
| Botão | `ctrl+x 4`, `ctrl+x 0`, `[` (Issues) | `problemas do manual (3)` sob a lista e `m: problemas do manual` no rodapé | passou |
| Lista | `m` | Alta 01, Alta 02, Baixa 01, nessa ordem; sob o cursor `src/a.py:1`, `01 · API`, `sem issue · a nova issue do problema` | passou |
| Página do módulo | `o` | `xdg-open …/manual_tecnico/modulos/01-api.html` | passou |
| Rascunho | `a` | campo `issue nova do problema em eusener/ec-studio-teste-manual` com o título, a urgência, o módulo, o caminho e os blocos `text` | passou |
| Publicar | Enter, `a` | rótulo `publicar issue "Entrada sem validação aceita qualquer te…" em …? a de novo`; a #1 foi criada com o rótulo `manual-tecnico` (criado agora, cor `5319E7`) e com `<!-- ec-studio:manual-problema 01:9b13ca1018f3 -->` no fim do corpo | passou |
| Ligação depois de criar | — | **falhou na primeira vez**: a linha continuou `sem issue` até um `r` alguns segundos depois. Veja abaixo | corrigido |
| Duplicada | nova sessão, `a` no 01 | `já tem #1: nova issue? a de novo`, sem abrir o campo | passou |
| Mesmo texto em outro módulo | `j` até o 02 | `sem issue`: o 02 tem identidade própria (`02:9b13ca1018f3`) | passou |
| Publicar no 02 (com a correção) | `a`, Enter, `a` | a #2 foi criada, e a linha mostrou `#2` e `#2 aberta` na hora | passou |
| Filtro | `f`, `Baixa`, Enter | só `Baixa · 01 · Sem teste do caminho feliz` | passou |
| Volta | `h` | a lista de issues, com a #2 e a #1 e o rótulo `manual-tecnico` em cada uma | passou |

### O defeito achado e corrigido

Logo depois do `gh issue create`, a busca `gh issue list --label manual-tecnico` do GitHub ainda não trazia a issue nova. A releitura do passo 4 do D6 substituía o `byId` e apagava a ligação que `linkManualIssue` tinha acabado de gravar. O problema voltava a `sem issue`, e um novo `a` nesse intervalo criaria uma duplicata sem a confirmação.

Correção, em `hooks/issues/state.ts`: as ligações feitas nesta sessão ficam guardadas por repositório. Cada leitura bem-sucedida as soma às lidas, até o GitHub passar a trazê-las. O teste `GitHub lagging behind: a read without the new issue keeps the link, and a asks before a second one` cobre o caso; sem a correção, ele falha.

## O que não foi conferido

- Numa sessão real, as falhas do `gh` (rótulo sem permissão, `HTTP 502`, mais de 500 issues com o rótulo, tempo esgotado ao criar). Elas estão cobertas pelos testes com o `gh` simulado.
- Uma issue fechada (`#n fechada`) na sessão real; só nos testes.

## Limpeza

O repositório `eusener/ec-studio-teste-manual` foi apagado com `gh repo delete --yes`, com a confirmação da pessoa; o `gh repo view` depois disso respondeu `Could not resolve to a Repository`. O projeto de teste em `$CLAUDE_JOB_DIR/tmp/e2e` também foi apagado.
