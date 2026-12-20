# Verificação: fix-pane-footer-stale-text

## Reprodução (1.1) · 2026-12-19

ec-studio 0.5.0 instalado, projeto de `media/capturas/demo.sh`, tmux com 24 linhas. Script em `$CLAUDE_JOB_DIR/tmp/rodape/rodape.mjs` (fora do repositório). Linha de teclas de cada caso, recortada nas colunas do painel:

| Terminal | Painel | Caso | Régua só `─` | Linha de teclas limpa | Linha de teclas |
|---|---|---|---|---|---|
| 160 | 71 | CODE | sim | não | `c: commit6 m: mensagemáss: pushnva: stage tudo …  0: ajuda` |
| 160 | 71 | NORMAL | sim | não | `ctrl+x 0 entrar · ctrl+x 1-5 abasl.` |
| 160 | 160 | Workbench | sim | não | `c: commite4m: mensagemoss: pushCsa: stage tudodeu: unstage tudoast: fetch …` |
| 120 | 53 | CODE | sim | não | `c: commit2 m: mensagemáss: pushnviar …  0: ajuda` |
| 120 | 53 | NORMAL | sim | não | `ctrl+x 0 entrar · ctrl+x 1-5 abasr` |
| 120 | 120 | Workbench | sim | não | `c: commit  m: mensagemars: push …` |

Os restos ficam nos vãos entre as teclas e depois da última, não na régua. Nenhum hash de commit apareceu inteiro; os restos são pedaços das linhas da aba. O Workbench só ganha a tela cheia quando o `ctrl+x 6` vem do NORMAL; a partir do CODE ele abre na doca.

## Depois da correção (2.3) · 2026-12-19

Mesmo script e mesmos casos, com `claude --plugin-dir mods/ec-studio`. Cada caso foi conferido em duas posições da rolagem (`k` 7 vezes):

| Terminal | Painel | Caso | Régua só `─` | Limpa | Limpa depois de rolar | Restos de commit | Linha de teclas |
|---|---|---|---|---|---|---|---|
| 160 | 71 | CODE | sim | sim | sim | nenhum | `x: descartar  e: helix  v: histórico/blame  y: agente  …  0: ajuda` |
| 160 | 71 | NORMAL | sim | sim | sim | nenhum | `ctrl+x 0 entrar · ctrl+x 1-5 abas` |
| 160 | 160 | Workbench | sim | sim | sim | nenhum | `c: commit  m: mensagem  s: push  …  k: sobe  0: ajuda` |
| 120 | 53 | CODE | sim | sim | sim | nenhum | `x: descartar  e: helix  v: histórico/blame   0: ajuda` |
| 120 | 53 | NORMAL | sim | sim | sim | nenhum | `ctrl+x 0 entrar · ctrl+x 1-5 abas` |
| 120 | 120 | Workbench | sim | sim | sim | nenhum | `c: commit  m: mensagem  …  n: nova branch    0: ajuda` |

- Teclas: em CODE, `0` abre a ajuda (o rodapé mostra `0: fechar`) e fecha (`0: ajuda`), nas duas larguras; `k` move o cursor, e a linha de teclas muda com a linha nova (e continua limpa).
- Ajuda com a aba rolada, a 120 colunas: no 0.5.0 o rodapé saía `-: recolheria ao agente (fora dos arquivos, 0: fechar`; agora sai `-: recolher … 0: fechar`.
- A primeira forma da camada (absoluta, sob a legenda no fluxo) limpava as abas, mas apagava o rodapé da ajuda com a aba rolada (as duas linhas em branco). A forma final (camada no fluxo, legenda absoluta por cima) foi a conferida acima.

## Validação final (2.4 e 3.1) · 2026-12-19

- `claude plugin test ec-studio`: 263 testes, 0 falhas (o teste novo do rodapé falhava antes da correção porque o nó `footer-clear` não existia).
- `claude plugin validate ec-studio`: passou, só com os avisos informativos de sempre.
- `node scripts/check-docs.mts`: "docs match tabs.ts (7 chords, 37 keys)". O README do mod não mudou.

## Publicação (3.2) · 2026-12-19

- Com a confirmação do usuário: `scripts/release.sh patch -m "fix(ec-studio): rodapé do painel sem restos da aba"`. Validação, testes do mod, testes dos scripts e `check-docs` passaram dentro do script.
- Commit `f635265`, tag `ec-studio-v0.5.1` no remoto (`git ls-remote`), e `claude plugin list` mostra a 0.5.1 instalada.
