# Spike do Workbench (tarefa 1.4)

Data: 2026-12-18. Claude Code 2.1.352, terminal de 200 × 50 (tmux), layout de tela cheia com a doca à direita.

## Como foi medido

- Uma cópia descartável do mod rodou com `claude --plugin-dir <cópia>` e o `ec-studio@ec-studio` instalado desligado (`--settings`).
- A cópia gravava um arquivo por valor visto:
  - o `e.props.placement` de cada render da doca e do Workbench;
  - o texto de `$.prompt.read()` a cada abertura do Workbench.
- As teclas foram mandadas com `tmux send-keys`, e a tela foi lida com `capture-pane`.
- O código do spike foi apagado depois.

## Resultado por gatilho

| Gatilho | Rascunho no prompt | `full` funciona? | `placement` recebido | `$.prompt.read()` |
|---|---|---|---|---|
| `ctrl+x 6` (ação emprestada) | não | sim | `dock` no primeiro render, depois `full` | `""` |
| `ctrl+x 6` | sim (`rascunho do spike`) | não: o Workbench vira aba na coluna da doca | só `dock`; o aviso "sem tela cheia aqui" aparece | `"rascunho do spike"` (lido) |
| `/ec-wb` (comando de barra) | não há: o comando ocupa o prompt | sim | `dock`, depois `full` | `""` |
| `.` em CODE (tecla na doca) | não | não: o Workbench vira uma aba inativa no grupo da doca e nunca é desenhado | nenhum render do Workbench | `""` |
| `.` em CODE | sim | não se aplica: com rascunho, `ctrl+x 0` não leva o foco à doca, e o `.` vai para o prompt | — | — |

## Outras observações

- **Fallback.** Fora da tela cheia, o Workbench recebe `dock`, e não `inline`. O aviso de `register.tsx` ("sem tela cheia aqui") aparece como previsto.
- **`q` no Workbench em tela cheia.** Fecha o Workbench, e a doca volta.
- **`q` depois de abrir pelo `.`.** Não fecha nada, porque o foco continua na doca. Teclar `.` de novo fecha a aba escondida.
- **Rascunho no prompt.** Os acordes `ctrl+x 1`–`5` trocam a aba, mas não entram em CODE, e `ctrl+x 0` também não. O motor não tira o foco de um prompt com texto.
- **Leitura do rascunho.** `$.prompt.read()` lê o rascunho nos dois gatilhos em que ele pode existir.

## Conclusão

- **Funciona:** `ctrl+x 6` e `/ec-wb` dão tela cheia com o prompt vazio.
- **Falha:** a tecla `.` em CODE não dá. O cenário "Abrir o Workbench na aba Diffs" (spec `studio-pane-layout`) falha na sessão real, embora os testes do mod passem: o motor de teste não reproduz esse lugar.
- **Rascunho no prompt:** sem tela cheia, o Workbench cai na doca com o aviso, como o fallback do D3 prevê.

`$.ui.focus` não serve de saída, porque exige a `key` de um elemento já desenhado. Corrigir o `.` fica como pendência desta change (ver `VERIFY.md`).
