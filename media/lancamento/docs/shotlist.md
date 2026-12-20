# ec-studio: roteiro

45 s · 128 bpm · 96 batidas · formato 16x9 · trilha house sintetizada (A dórico, semente 7) · sem locução

Aprovado pelo usuário em 2026-12-19, com o gancho no agente trabalhando e os dois comandos de instalação no cartão final.

Dados do roteiro em `docs/tomadas.json` (o `film.js` lê de lá; esta tabela sai de `python3 shotlist.py`). Recortes em células da captura [coluna, linha, colunas, linhas]; "célula" é a altura de uma linha de terminal no quadro de 1080 no fim do zoom (mínimo 26 px). Storyboard: `node storyboard.mjs` → `out/lancamento/storyboard.png`.

| # | batidas | tempo | área | captura e recorte final | célula | legenda | movimento | sons |
|---|---|---|---|---|---|---|---|---|
| 1 | 0–4 | 0.00–1.88 | Gancho | `agente-01.png` [2, 8, 70, 16] | 61 px | Git, specs, issues e manual. | o chat do agente trabalhando, sem o painel, com um empurrão lento; o título entra palavra por palavra | impact@0, tick@2 |
| 2 | 4–8 | 1.88–3.75 | Gancho | `agente-01.png` [20, 0, 140, 34] | 30 px | **ec-studio** · Ao lado da conversa. | o enquadramento abre para a captura inteira e o painel desliza da direita (mola snappy) no tempo 4 | whoosh@4, pop@5 |
| 3 | 8–12 | 3.75–5.62 | Git | `git.png` [0, 2, 71, 9] | 60 px | Stage e commit sem digitar git. | zoom log para o stage | impact@8, click@10 |
| 4 | 12–18 | 5.62–8.44 | Git | `git.png` [0, 22, 71, 13] | 60 px | Branches, stash e sincronização. | pan vertical do botão commit até os branches | click@12, tick@14, tick@16 |
| 5 | 18–28 | 8.44–13.12 | Git | `git.png` [0, 25, 54, 4] → `git-merge.png` no 20 | 79 px | Conflitos previstos antes do merge. | a área dos branches; no tempo 20 corta para a mesma área com o menu do v aberto e a previsão; empurra até a linha no 22 | click@18, pop@20, blip@22, sub@24 |
| 6 | 28–32 | 13.12–15.00 | Specs | `changes.png` [0, 0, 71, 13] | 60 px | Changes do OpenSpec, com progresso. | corte seco na troca de aba; a barra de add-export em destaque | impact@28, tick@30 |
| 7 | 32–38 | 15.00–17.81 | Specs | `detalhe.png` [0, 8, 71, 13] | 60 px | Tarefas, artefatos e revisão. | zoom log da barra até a revisão aberta | click@32, tick@35 |
| 8 | 38–42 | 17.81–19.69 | Issues | `issues.png` [0, 3, 71, 9] | 60 px | Issues do GitHub ligadas às changes. | plano parado; o ⇐ add-export ganha o sublinhado coral | click@38, blip@40 |
| 9 | 42–46 | 19.69–21.56 | Issues | `issue-armada.png` [0, 10, 71, 6] | 60 px | Issue nova: a, escreve, a de novo. | empurra até o rótulo armado | type@42, tick@44 |
| 10 | 46–52 | 21.56–24.38 | Issues | `issue-publicada.png` [0, 3, 71, 8] | 60 px | Publicada no repositório. | corte no tempo 46; a #7 no topo da lista | pop@46, bell@47 |
| 11 | 52–58 | 24.38–27.19 | Projeto | `resumo.png` [0, 2, 71, 16] | 60 px | O projeto num relance. | zoom log para o bloco do git | impact@52, tick@55 |
| 12 | 58–68 | 27.19–31.88 | Manual | `manual.png` [0, 7, 71, 5] | 60 px | Um manual técnico que avisa quando envelhece. | empurra até DESATUALIZADO no tempo 62 | click@58, blip@62, thud@64 |
| 13 | 68–70 | 31.88–32.81 | Arquivos | `arquivos.png` [0, 0, 71, 14] | 60 px | Arquivos, diffs e Workbench. | corte seco | click@68 |
| 14 | 70–72 | 32.81–33.75 | Diffs | `diff.png` [0, 9, 71, 13] | 60 px | Arquivos, diffs e Workbench. | corte seco | click@70 |
| 15 | 72–76 | 33.75–35.62 | Workbench | `workbench.png` [48, 9, 80, 14] | 53 px | Arquivos, diffs e Workbench. | a tela cheia abre; zoom log para o diff | whoosh@72, click@74 |
| 16 | 76–80 | 35.62–37.50 | Agente | `agente-01.png` [0, 1, 50, 4] | 85 px | Você pede no chat. | tela de ambiente; zoom até o pedido no tempo 78 | click@76, type@78 |
| 17 | 80–88 | 37.50–41.25 | Agente | `agente-01.png` [89, 0, 54, 3] → `agente-03.png` no 84 | 79 px | O painel mostra o progresso. | a barra de add-export em 3/6; no tempo 84 corta para a mesma linha em 6/6 | click@80, bell@84 |
| 18 | 88–96 | 41.25–45.00 | Cartão final | `chat-com-painel.png` [0, 0, 160, 41] | 26 px | **tudo sem sair do Claude Code** · `claude plugin marketplace add eusener/ec-studio-claude` · `claude plugin install ec-studio@ec-studio` | a doca recolhe (88–89); a frase entra no 89, o comando no 90; parado do 90 ao 96 (2,8 s) | impact@88, bell@89 |

## Notas

- Uma coisa nova a cada 2 a 4 batidas; o maior intervalo sem evento novo é de 4 batidas (1,9 s).
- Trocas de seção nos tempos fortes com `impact`: 0, 8 (Git), 28 (Specs), 52 (Projeto), 88 (cartão).
- As tomadas 1, 2, 16 e 17 usam as capturas reais do agente executando a `add-export`; a 17 corta entre dois estados reais da mesma linha, 3/6 (agente-01) e 6/6 (agente-03).
- Na tomada 15, a tela cheia do Workbench é ambiente (célula de 24 px); o que se lê é o diff, no fim do zoom.
- O chat do agente saiu em inglês; o que a legenda aponta para ler é o pedido em português e o painel.
