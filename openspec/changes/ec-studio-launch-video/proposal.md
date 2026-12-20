# Proposal

## Why

O ec-studio não tem nenhuma imagem nem vídeo. O README descreve as cinco abas, as teclas e o fluxo spec-driven só em texto, e quem chega ao repositório não vê o painel funcionando. A versão 0.5.0 fecha o conjunto de Git, Specs, Issues e Manual Técnico, e é um bom momento para mostrar o que ele faz numa peça curta: a vantagem principal, "tudo sem sair do Claude Code", aparece melhor em movimento do que numa lista de teclas.

## What Changes

- **Vídeo de lançamento de 45 s em 16:9**, feito com a skill `motion-reel`. É um filme em canvas, gerado por código e renderizado quadro a quadro, com trilha eletrônica e efeitos sonoros sintetizados, sem locução e com o texto em português. Ele mostra o painel real em uso nas quatro áreas (Git; Specs e Issues; Projeto e Manual; Arquivos, Diffs e Workbench) e numa tomada do agente trabalhando no chat com o painel ao lado. A mensagem principal é "tudo sem sair do Claude Code", e o fim traz o comando de instalação.
- **Capturas reais do painel.** O ec-studio não tem site, então o passo de coletar telas da skill vira uma captura feita pelo agente. Ele monta um projeto de demonstração, abre o Claude Code real com o ec-studio num tmux, guarda a tela com as cores (`capture-pane -e`) e a converte em PNG de alta resolução, sem dados do usuário. Uma varredura automática do texto de cada tela barra dados pessoais antes de qualquer PNG. Para a sub-aba Issues, um repositório privado temporário no GitHub recebe issues de demonstração e é apagado depois que o usuário aprova o vídeo.
- **Projeto do filme no repositório.** Uma pasta `media/` passa a ter o `package.json` com o Playwright, o filme `media/lancamento/` (código, roteiro, guia de estilo, crítica, capturas, pôster) e o script de captura. Os MP4, os frames, as folhas de contato e o `node_modules` vão para o `.gitignore`.
- **Publicação.** O `final.mp4` vai anexado a uma release do GitHub em `eusener/ec-studio-claude` (privado), criada sobre a tag que já existe da versão mostrada (`ec-studio-v0.5.0`). Depois da release, o README do mod passa a abrir com o pôster, que leva a esse vídeo.

## Capabilities

### New Capabilities

- `launch-video`: o vídeo de lançamento do ec-studio. Cobre o conteúdo e a mensagem, o formato técnico e o áudio, a legibilidade, a regra de só usar telas reais, as capturas sem dados pessoais, o roteiro aprovado antes da animação, a crítica em rodadas e a reprodutibilidade a partir do código commitado.

### Modified Capabilities

- `studio-distribution`: requisito novo para o README do mod mostrar o pôster do vídeo de lançamento com link para a release.

## Impact

- Pasta nova `media/` na raiz do repositório: `package.json` (Playwright como dependência de desenvolvimento), `lancamento/` (projeto do filme) e `capturas/` (script que monta o projeto de demonstração e gera os PNG).
- `.gitignore`: `media/out/`, `media/node_modules/` e arquivos de áudio e vídeo gerados.
- `mods/ec-studio/README.md`: o pôster com link para o vídeo, logo no início.
- GitHub: uma release na tag `ec-studio-v0.5.0` com o `final.mp4` anexado. Um repositório privado temporário criado e apagado durante as capturas.
- Nenhuma mudança no código do mod.
- Dependências locais: skill `motion-reel`, node 18+, ffmpeg, ffprobe, uv, Playwright e Chromium, e tmux para as capturas.
