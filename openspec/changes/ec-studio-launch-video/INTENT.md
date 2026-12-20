---
change: ec-studio-launch-video
created: 2026-12-19
depends_on: []
issues: []
---

# Intent: vídeo de lançamento do ec-studio

## Pedido original

> usando as skills de motion crie um video de lançamento do plugin ec-studio , demonstrando suas funcionalidades e vantegens de uso , me entreviste para clarificar

Respostas da entrevista (2026-12-19):
- 45 segundos, em 16:9;
- as telas reais vêm de capturas que o agente faz do painel, num projeto de demonstração, sem dados do usuário em tela;
- o texto na tela fica em português;
- as funcionalidades mostradas são Git, Specs e Issues, Projeto e Manual, e Arquivos, Diffs e Workbench;
- a trilha é eletrônica sintetizada, sem locução;
- a mensagem principal é "tudo sem sair do Claude Code";
- a identidade visual é a do painel;
- o projeto do filme fica no repositório e os MP4 ficam fora, com o vídeo final anexado a uma release do GitHub e ligado no README;
- o vídeo tem uma tomada do agente trabalhando no chat com o painel mostrando o efeito ao lado (resposta da revisão);
- o lançamento é para quem tem acesso ao repositório privado `eusener/ec-studio-claude`: a release e o README são desse repositório, e torná-lo público fica fora desta change.

## Problema

O ec-studio não tem nenhuma imagem nem vídeo. O README descreve cinco abas, dezenas de teclas e o fluxo spec-driven só em texto. Quem chega ao repositório não vê o painel funcionando, e o que ele tem de mais forte (Git, OpenSpec, issues e o manual num painel ao lado do chat) fica difícil de perceber sem instalar.

## Objetivo

Um vídeo de lançamento de 45 segundos, em 16:9, feito com a skill `motion-reel`, que mostra o painel real em uso. Ele precisa deixar claro que tudo acontece sem sair do Claude Code, e fica ligado no README.

## Fora de escopo

- Locução, legendas faladas e versões em outros idiomas.
- Cortes para redes sociais (9:16, 1:1) e versões de outras durações.
- Telas inventadas ou mockups: só capturas reais do painel.
- Mudanças no código do mod ec-studio.
- Um site do ec-studio.
- Divulgação em redes sociais: a change só entrega o vídeo, a release e o link no README.
- Tornar o repositório `eusener/ec-studio-claude` público.

## Critérios de sucesso

- `final.mp4` em 16:9, com 45 s (±0,5 s), 60 fps, H.264 yuv420p e áudio a −14 LUFS (±1 LU) com pico verdadeiro até −1 dBTP, medidos com o `ebur128` do ffmpeg.
- Toda tela do ec-studio no vídeo é uma captura real do painel, num projeto de demonstração, sem nenhum dado pessoal ou de cliente.
- O vídeo mostra, nesta ordem ou noutra aprovada no roteiro, as quatro áreas: Git; Specs e Issues; Projeto e Manual; Arquivos, Diffs e Workbench. Tem uma tomada do agente trabalhando no chat com o painel ao lado. Termina com um cartão final de pelo menos 1,5 s, com a mensagem "tudo sem sair do Claude Code" e os dois comandos de instalação (marketplace e plugin).
- O roteiro (`shotlist.md`) é aprovado pelo usuário antes da animação.
- A crítica da skill passa por pelo menos 3 rodadas, com todas as notas 8 ou mais.
- Todo texto que precisa ser lido tem altura de x de pelo menos 22 px no quadro de 1080p (texto de terminal: célula de pelo menos 26 px) e é legível na folha de contato em tamanho de celular.
- O projeto do filme está commitado. Os MP4, os frames e o `node_modules` estão no `.gitignore`.
- O vídeo está anexado a uma release do GitHub, e o README mostra o pôster com link para ele.

## Premissas e restrições

- A skill `motion-reel` 1.3.0 (plugin Motion Reel) está instalada, assim como node 18+, ffmpeg, ffprobe, uv, tmux, o CLI `openspec`, o `gh` com login e o Claude Code com o ec-studio instalado. O Playwright com o Chromium e o `opentype.js` são instalados na pasta `media/`.
- O ec-studio não tem site, então o `gather.mjs` não se aplica. As telas e a paleta vêm das capturas do painel numa sessão real do Claude Code.
- O projeto de demonstração e qualquer repositório temporário no GitHub (para a sub-aba Issues) não mostram dados do usuário. O nome de conta que aparece na tela é o dono do plugin, `eusener`, que já é o autor público.
- Criar um repositório temporário, criar issues nele, publicar a release e apagar o repositório no fim são ações externas: cada uma é confirmada com o usuário na implementação. O repositório de demonstração só é apagado depois que o usuário aprova o vídeo, para permitir recapturas.
- A tomada do agente usa uma conversa real com o modelo no projeto de demonstração, o que custa alguns minutos e tokens.
- O vídeo mostra a versão publicada do ec-studio que o cabeçalho do painel exibe nas capturas (0.5.0 hoje). A release usa a tag que já existe dessa versão.
