"""shotlist.py: escreve lancamento/docs/shotlist.md a partir de lancamento/docs/tomadas.json."""
import json
from pathlib import Path

FILME = Path(__file__).resolve().parent / "lancamento"
d = json.loads((FILME / "docs/tomadas.json").read_text())
P = 0.46875
AREA = {1: "Gancho", 2: "Gancho", 3: "Git", 4: "Git", 5: "Git", 6: "Specs", 7: "Specs", 8: "Issues", 9: "Issues",
        10: "Issues", 11: "Projeto", 12: "Manual", 13: "Arquivos", 14: "Diffs", 15: "Workbench", 16: "Agente",
        17: "Agente", 18: "Cartão final"}
L = ["# ec-studio: roteiro", "",
     "45 s · 128 bpm · 96 batidas · formato 16x9 · trilha house sintetizada (A dórico, semente 7) · sem locução", "",
     "Aprovado pelo usuário em 2026-12-19, com o gancho no agente trabalhando e os dois comandos de instalação no cartão final.", "",
     "Dados do roteiro em `docs/tomadas.json` (o `film.js` lê de lá; esta tabela sai de `python3 shotlist.py`). Recortes em células da captura [coluna, linha, colunas, linhas]; \"célula\" é a altura de uma linha de terminal no quadro de 1080 no fim do zoom (mínimo 26 px). Storyboard: `node storyboard.mjs` → `out/lancamento/storyboard.png`.", "",
     "| # | batidas | tempo | área | captura e recorte final | célula | legenda | movimento | sons |",
     "|---|---|---|---|---|---|---|---|---|"]
for t in d["tomadas"]:
    c = t["ate"]; s = min(1920 / (c[2] * 18), 1080 / (c[3] * 40)); b = t["batidas"]
    cap = f"`{t['captura']}.png` {c}" + (f" → `{t['depois']['captura']}.png` no {t['depois']['batida']}" if "depois" in t else "")
    if t.get("cartao"):
        leg = f"**{t['titulo']}** · " + " · ".join(f"`{x}`" for x in t["comando"])
    else:
        leg = (f"**{t['titulo']}** · " if "titulo" in t else "") + t["legenda"]
    L.append(f"| {t['n']} | {b[0]}–{b[1]} | {b[0]*P:.2f}–{b[1]*P:.2f} | {AREA[t['n']]} | {cap} | {40*s:.0f} px | {leg} | {t['movimento']} | {', '.join(t['som'])} |")
L += ["", "## Notas", "",
      "- Uma coisa nova a cada 2 a 4 batidas; o maior intervalo sem evento novo é de 4 batidas (1,9 s).",
      "- Trocas de seção nos tempos fortes com `impact`: 0, 8 (Git), 28 (Specs), 52 (Projeto), 88 (cartão).",
      "- As tomadas 1, 2, 16 e 17 usam as capturas reais do agente executando a `add-export`; a 17 corta entre dois estados reais da mesma linha, 3/6 (agente-01) e 6/6 (agente-03).",
      "- Na tomada 15, a tela cheia do Workbench é ambiente (célula de 24 px); o que se lê é o diff, no fim do zoom.",
      "- O chat do agente saiu em inglês; o que a legenda aponta para ler é o pedido em português e o painel.", ""]
(FILME / "docs/shotlist.md").write_text("\n".join(L))
print("lancamento/docs/shotlist.md")
