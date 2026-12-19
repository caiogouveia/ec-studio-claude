# Verificação: create-github-issue

## Verificação automática (4.1)

Em 2026-12-19:

| Verificação | Resultado |
|---|---|
| `claude plugin validate mods/ec-studio` | passou. Avisos: o ícone e a linha de instalação do README, de sempre, e os quatro erros de tipo de `tests/git-more.test.tsx`, que já existiam |
| `claude plugin test mods/ec-studio` | 262 passaram e 0 falharam. São 29 testes novos em `tests/spec.test.tsx`, um por cenário da spec mais os das funções puras, do argv e dos limites |
| `node scripts/check-docs.mts` | `docs match tabs.ts (7 chords, 37 keys)` |
| `openspec validate create-github-issue --strict` | válida |

## Sessão real (4.2)

Ambiente:
- Claude Code num tmux de 200 × 50;
- o mod carregado por `claude --plugin-dir mods/ec-studio`, com o `ec-studio@ec-studio` instalado desligado (`--settings`);
- um projeto de teste em `$CLAUDE_JOB_DIR/tmp/v42/app`, com OpenSpec e a change `demo-export` (INTENT.md com `issues: []`);
- o repositório privado novo `eusener/ec-studio-issue-test`, criado para isto (nunca o `eusener/ec-studio-claude`).

| Caminho | Passos | Esperado | Visto | Resultado |
|---|---|---|---|---|
| Issue solta | `ctrl+x 4`, `ctrl+x 0`, `[` (Issues), `a`, título e corpo, Enter | campo de várias linhas; Enter guarda, sem publicar, e arma o rótulo | rodapé com `a: nova issue`. Depois do Enter, `publicar issue "Teste do ec-studio: issue solta" em eusener/ec-studio-issue-test? a de novo`, e o `gh issue list` continuava vazio | passou |
| Publicar | `a` em até 5 s | issue criada, lista relida, cursor nela, campo fechado | a #1 foi criada com o título e o corpo digitados; a lista mostrou `❯ #1 Teste do ec-studio: issue solta`, e o campo sumiu | passou |
| Issue da change | `]` (Changes), `a` na `demo-export` | campo preenchido pelo INTENT.md, sem publicar | o campo `issue nova de demo-export` abriu com o título do intent e, no corpo, o objetivo, o problema, os critérios e `Change do OpenSpec: \`demo-export\`` | passou |
| Publicar e ligar | Enter, `a` | rótulo com `e ligar a demo-export`; número no INTENT.md; sub-aba e seleção iguais | rótulo `publicar issue "Exportar relatório de teste" em eusener/ec-studio-issue-test e ligar a demo-export? a de novo`; a #2 foi criada com o corpo esperado; o INTENT.md passou para `issues: [2]`; a linha da change mostrou `demo-export #2`; a sub-aba Changes não mudou | passou |

Limpeza: as issues #1 e #2 foram apagadas com `gh issue delete --yes`, e o `gh issue list --state all` saiu vazio. O repositório vazio `eusener/ec-studio-issue-test` continua lá, porque apagá-lo exige o escopo `delete_repo`, que o `gh` desta máquina não tem.

Dois pontos vistos na sessão:
- **Janela de 5 segundos.** Na primeira tentativa, o segundo `a` veio depois de passar a janela da confirmação: o `gh issue list` rodou entre os dois toques. O `a` reabriu o campo com o texto guardado e nada foi publicado. É o comportamento dos dois toques (`CONFIRM_MS`).
- **Rótulo repetido, já corrigido.** Com o campo aberto na sub-aba Issues, o botão `nova issue` repetia o rótulo armado que o cabeçalho do campo já mostrava. Agora o botão some enquanto o campo da sub-aba está à mostra, e um teste cobre isso.

## O que não foi conferido

- Numa sessão real, os estados de falha (sem `gh`, sem login, issues desativadas, 403, tempo esgotado). Eles estão cobertos pelos testes com o `gh` simulado.
- A substituição de rascunho entre as origens e a linha fixa `acrescente <n> em issues`, também só nos testes.
