# Vídeo de lançamento do ec-studio

O projeto do vídeo de lançamento (45 s, 16:9, 60 fps) que acompanha a release `ec-studio-v0.5.0`. O filme é um canvas em que cada quadro é uma função pura do tempo, renderizado quadro a quadro pela skill `motion-reel`. Todas as imagens são capturas reais do painel. A trilha e os efeitos são sintetizados em código.

O MP4 não fica no git: ele é anexado à release. Ficam no git o código, as capturas, o roteiro e o pôster.

## Pastas

| Caminho | O que é |
|---|---|
| `lancamento/film.js` | o filme: executa o roteiro em `docs/tomadas.json` |
| `lancamento/docs/` | `tomadas.json` (o roteiro aprovado), `shotlist.md` (o mesmo, em tabela), `style_guide.md`, `critique.md` (as rodadas de crítica) |
| `lancamento/assets/shots/` | as capturas, cada uma com o texto do recorte (`.txt`) |
| `lancamento/fonts/` | Inter Display e JetBrainsMono Nerd Font, com as licenças |
| `lancamento/beats.json` | a grade de batidas medida (128 bpm, 96 batidas) |
| `lancamento/poster.png` | o pôster usado no README do mod |
| `capturas/` | o projeto de demonstração (`demo.sh`, `etapas/`) e a captura pelo tmux |
| `out/` | saídas do render (fora do git) |

## Versões usadas

| Ferramenta | Versão |
|---|---|
| skill `motion-reel` (plugin) | 1.3.0 |
| Node | 26.14.0 |
| Playwright (Chromium) | 1.66.1 |
| ffmpeg | n9.1 |
| uv | 0.13.12 |
| `openspec` | 2.2.0 (só para a captura) |

O `mr.mjs` acha a skill pela variável `MOTION_REEL_SKILL` ou pela cópia mais nova no cache de plugins do Claude Code.

## Reproduzir o vídeo

Não precisa do Claude Code nem do GitHub: tudo sai do que está no repositório.

```
cd media
npm ci
npx playwright install chromium
npm run trilha     # music.wav e beats.json (determinístico: seed 7)
npm run final      # vídeo, efeitos, mix a -14 LUFS e pôster
```

O resultado fica em `out/lancamento/final.mp4` e `out/lancamento/poster.png`. Para conferir sem renderizar tudo, `npm run contato` gera uma folha de contato com um quadro por batida.

Outros scripts:

- `npm run testar`: confere os glifos das fontes e a varredura de dados pessoais.
- `node mr.mjs <script> ...`: roda qualquer script da skill (`render`, `sfx`, `mix`, `sync`...).
- `python3 shotlist.py` e `node storyboard.mjs`: regeneram `docs/shotlist.md` e o storyboard a partir de `tomadas.json`.

## Refazer as capturas

É um caminho à parte e só faz falta se o painel mudar. Ele precisa de:

- o Claude Code com o ec-studio da versão publicada;
- o `gh` autenticado;
- o `tmux`, o `openspec` e o `python3`;
- um repositório de demonstração novo no GitHub.

1. `npm run demo`: monta o projeto de demonstração em `/tmp/ec-studio-demo/loja`, com autor, datas e conteúdo fixos.
2. Crie o repositório privado `eusener/ec-studio-demo` e faça o push do `main` e das branches. Depois crie as três issues, nesta ordem:
   - #1 "Exportar pedidos em CSV para o financeiro"
   - #2 "Frete do Norte está caro"
   - #3 "Busca de produtos por nome"
3. `DEMO_REMOTE=https://github.com/eusener/ec-studio-demo.git npm run capturar`: abre o Claude Code no tmux e passa por cada cena de `capturas/cenas.json`. Ela confere que o ec-studio instalado é de uma tag publicada e grava `lancamento/assets/shots/<cena>.png` e `.txt`.
   - `node capturas/capturar.mjs agente` grava a tomada do agente trabalhando, que fica de fora por padrão.
   - Cada cena passa pela varredura de dados pessoais (`capturas/varredura.mjs`) antes de virar PNG. Se ela achar alguma coisa, a cena falha.
4. Olhe cada PNG. Depois apague o repositório de demonstração.

Se os recortes mudarem, ajuste `de` e `ate` em `lancamento/docs/tomadas.json` (em células: coluna, linha, colunas, linhas). Depois rode a crítica de novo, como está descrito em `docs/critique.md`.
