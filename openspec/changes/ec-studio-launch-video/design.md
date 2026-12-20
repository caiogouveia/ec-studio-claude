# Design

## Context

Motivação e escopo estão em `proposal.md`, e o objetivo e as respostas da entrevista em `INTENT.md`. O que vale para o vídeo está em `specs/launch-video/spec.md`. A peça é feita com a skill `motion-reel`, do plugin Motion Reel. Ela monta um filme em canvas que é função pura do tempo (`window.seek(t)`), com trilha e efeitos sonoros sintetizados. O render é quadro a quadro pelo Playwright e Chromium, com a mixagem a −14 LUFS. A skill segue estes passos:
1. coletar as telas reais;
2. escrever o guia de estilo;
3. montar a grade de batidas;
4. escrever o roteiro e parar para aprovação;
5. construir o `film.js`;
6. fazer no mínimo 3 rodadas de crítica sobre as folhas de contato;
7. renderizar e mixar;
8. entregar.

O que já existe:
- O ec-studio é um mod de terminal e não tem site, imagem nem vídeo. O passo 1 da skill (`gather.mjs <url>`) não se aplica.
- Nesta máquina estão o tmux, o node 26, o ffmpeg, o ffprobe e o uv. O terminal usa a fonte JetBrainsMono Nerd Font Mono, que tem os ícones do painel (`ICON` em `hooks/icons.ts`, na área de uso privado do Unicode). A Inter e a Inter Display também estão instaladas. As duas famílias têm licença OFL.
- O painel desenha com as cores do tema do Claude Code (`TONE` em `hooks/ui-kit.ts`): `claude` para a marca, `success`, `warning` e `error`, e as cores fixas `#c084fc` (git), `#60a5fa` (links) e `#f59e0b` (avisos neutros).
- As sessões reais já são conduzidas por tmux nas verificações das changes (`claude --plugin-dir`, `--settings` desligando o plugin instalado).
- O repositório `eusener/ec-studio-claude` é privado e ainda não tem nenhuma release, só as tags `ec-studio-v*`.

## Goals / Non-Goals

**Goals:**
- Capturas reais do painel, nítidas a 1080p, sem dados pessoais, geradas por um script que roda de novo.
- Um filme de 45 s que conta "tudo sem sair do Claude Code" passando pelas quatro áreas, com o roteiro aprovado antes da animação.
- Tudo o que gera o vídeo commitado, e nada do que é gerado no git.

**Non-Goals:**
- Cortes 9:16 e 1:1, locução, outra língua.
- Gravar a tela inteira do desktop ou vídeo de tela em tempo real: o filme é animado em cima de quadros parados.
- Mudar o código do mod para o vídeo ficar mais bonito.

## Decisions

### D1. Pasta `media/` na raiz
A skill pede que tudo rode a partir de uma "pasta do projeto", com o filme em `<film>/` e as saídas em `out/<film>/`. Essa pasta é `media/`:
- `media/package.json`: Playwright como dependência de desenvolvimento, e scripts `npm run` para cada etapa (capturar, contato, render, mix, pôster);
- `media/capturas/`: o projeto de demonstração e o script de captura (D2, D3);
- `media/lancamento/`: o filme (`film.json`, `index.html`, `film.js`, `lib/`, `fonts/`, `assets/`, `docs/`, `beats.json`, `audio/score.py` se houver);
- `media/out/`: as saídas da skill, fora do git.

O mod em `mods/ec-studio/` não muda, então nada do vídeo entra no plugin instalado.

Alternativa: a pasta do filme dentro de `mods/ec-studio/`. Rejeitada porque o `release.sh` commita a pasta do mod inteira e o plugin passaria a carregar o projeto do filme.

### D2. Projeto de demonstração
O `media/capturas/demo.sh` monta, sempre do zero, um repositório em `/tmp/ec-studio-demo/loja`. O caminho fica fora de `/home` para que nenhuma captura mostre a pasta pessoal. O repositório é uma loja fictícia em TypeScript e PHP, com o suficiente para cada aba ter o que mostrar:
- **Git:** uns 12 commits com datas fixas e autor "Equipe Loja"; os branches `main`, `feat/add-export` e `fix/login-timeout`; arquivos em stage, modificados e novos; um stash; uma tag `v1.2.0`. O branch `feat/add-export` fica à frente para a previsão de merge.
- **OpenSpec:** `openspec init` com as changes `add-export` (INTENT.md, artefatos, tarefas pela metade, revisão com uma pergunta aberta) e `fix-login-timeout` (dependendo da primeira), e uma change arquivada.
- **Manual Técnico:** `manual_tecnico/` com `config.json`, `modulos.json`, resumos e páginas de 3 módulos, no formato que o `manual.py` lê, e problemas de várias urgências. É o mesmo formato das fixtures dos testes do mod, com textos da loja.
- **Issues:** um repositório privado temporário no GitHub, `eusener/ec-studio-demo`, recebe o push e 3 issues de demonstração, criadas em ordem num repositório novo: a #1 é a citada no INTENT.md da `add-export` (`issues: [1]`, fixo no `demo.sh`). A "issue nova" das cenas é feita ao vivo na captura, pelo próprio painel: `a`, texto, Enter (uma cena com o rótulo `publicar issue …? a de novo`), `a` de novo (outra cena com a issue nova na lista). Ela vira a quarta issue do repositório. Antes de uma recaptura dessas cenas, a issue ao vivo anterior é apagada (`gh issue delete`). O GitHub não reaproveita números, então a issue nova de uma recaptura terá outro número, e o roteiro não depende dele.

O repositório de demonstração vive até o usuário aprovar o vídeo (tarefa 5.2), para que uma recaptura pedida pela crítica ou pelo usuário ainda tenha a sub-aba Issues. Só então ele é apagado. Se o trabalho parar no meio, a tarefa de apagar continua aberta, e o `VERIFY.md` registra que o repositório existe. A tarefa confere antes o escopo `delete_repo` no `gh auth status`.

Dados fixos (datas, autores, textos) fazem as capturas saírem iguais a cada execução.

### D3. Captura: tmux → ANSI → HTML → PNG
O `media/capturas/capturar.mjs` faz quatro coisas:
1. abre o Claude Code real num tmux de 160 × 45 no projeto de demonstração, com o ec-studio instalado pelo marketplace (não por `--plugin-dir`), numa conversa nova. O tmux roda com a barra de status desligada, e o Claude Code com um `--settings` próprio, sem a linha de status do usuário. A versão do ec-studio é a que o cabeçalho do painel mostra (`ec-studio v0.5.0`), e a captura confere esse texto;
2. em cada cena, manda as teclas reais (`ctrl+x 3`, `]`, `j`, `.`, ...) e espera a tela parar de mudar;
3. guarda a tela com as cores e os estilos (`tmux capture-pane -e -p`) e também em texto puro (`capture-pane -p`). O texto puro passa por uma varredura antes de qualquer PNG: endereços de e-mail, `/home/`, o nome da máquina (`hostname`), o usuário do sistema e o nome e o e-mail do `git config` global. Os padrões pessoais são lidos na hora, nunca gravados no repositório. Uma ocorrência faz a cena falhar sem gravar nada. O usuário do sistema desta máquina é o mesmo nome da conta do GitHub (`eusener`), que pode aparecer como autor. Por isso a varredura primeiro tira do texto as ocorrências permitidas, `eusener/ec-studio-demo` e `eusener/ec-studio-claude`, e só então procura o nome solto. A varredura cobre esses padrões. O plano, a organização e as conversas da conta não têm padrão fixo, e ficam por conta do recorte e da revisão visual de cada PNG antes do commit;
4. converte as sequências ANSI (cores de 24 bits, negrito, sublinhado, invertido) em HTML com a JetBrainsMono Nerd Font Mono, numa grade de células, e o Playwright tira o PNG com escala 2.

O resultado é a tela exata que o terminal mostra, com a cor de cada célula, em alta resolução: cerca de 2600 px de largura para 160 colunas. Cada cena vira `media/lancamento/assets/shots/<nn>-<nome>.png`, e um `cenas.json` guarda as teclas de cada cena para a captura poder ser refeita.

A tomada do agente (resposta da revisão) é a última cena capturada, porque o agente muda o projeto (tarefas marcadas, arquivos novos). Antes dela o `demo.sh` remonta o projeto do zero, e ele roda de novo antes de qualquer recaptura de outra cena. O trabalho do agente não é determinístico: se os momentos capturados não servirem, a cena é refeita do zero, no máximo 3 vezes, e depois disso o usuário escolhe entre as tentativas. É uma cena com uma conversa real: no projeto de demonstração, o pedido "execute a change add-export" vai ao chat, e o script captura a tela em alguns momentos do trabalho (o chat com as ferramentas rodando e a aba Specs com a barra de tarefas avançando). O agente trabalha só no projeto fictício. O texto do chat passa pela mesma varredura.

O fundo e a cor padrão do texto vêm do tema do terminal. Como as cores do painel saem do tema do Claude Code e chegam em 24 bits na própria sequência ANSI, elas são as reais.

Alternativas rejeitadas:
- `grim`, uma captura do desktop: pega o resto da tela do usuário, depende da resolução do monitor e não roda sem a sessão gráfica.
- Gravar a tela em vídeo: o filme da skill é função do tempo e se move sobre quadros parados, então o vídeo de tela não entra.
- Redesenhar o painel em canvas: viola o requisito "Só telas reais do painel".

### D4. Identidade visual
O guia de estilo (`docs/style_guide.md`) segue a regra da skill de uma fonte de título e uma de interface:
- **Fonte de interface:** a JetBrainsMono Nerd Font Mono, a mesma das capturas.
- **Fonte de título:** a Inter Display.
- **Fundo e cor de destaque:** o fundo escuro do terminal, com uma única cor de destaque, o coral do tema `claude`, lido de uma captura.
- **Cores fixas do painel:** roxo do git, azul dos links e âmbar dos avisos. Aparecem só dentro das capturas, nunca como cor de título.

Os arquivos das fontes vão para `media/lancamento/fonts/` (`display.*` e `ui.*`), com os arquivos de licença ao lado. A Inter e a JetBrains Mono são OFL. A versão Nerd Font junta glifos de outros conjuntos de ícones, com licenças próprias (OFL, MIT, Apache 2.0, CC BY 4.0), e o projeto Nerd Fonts distribui a fonte com esses avisos: o `LICENSE` dela vai junto. O `opentype.js`, usado para conferir os glifos, entra no `package.json`.

Sem referência de vídeo, o guia descreve os movimentos que a skill favorece:
- o painel "desliza" para o lado do chat, como a doca real;
- zoom em escala logarítmica numa região da captura, com um destaque desenhado sobre ela;
- troca de aba por corte seco no tempo forte, como o `ctrl+x <n>` faz.

### D5. Estrutura do filme e música
A trilha é sintetizada pela skill (`beats.py --synth --flavor house`), a cerca de 124 bpm, o que dá uns 93 tempos em 45 s. O roteiro sai dessa grade e é aprovado antes da animação, e a estrutura de partida é esta:

| Trecho | Tempo aproximado | O que mostra |
|---|---|---|
| Gancho | 0–4 s | o Claude Code com o chat, o painel entrando ao lado, e um título curto |
| Git | 4–13 s | branches, stage e commit, a previsão de merge |
| Specs e Issues | 13–24 s | as changes com tarefas e revisão, o Detalhe, as issues ligadas e a issue nova |
| Projeto e Manual | 24–32 s | o resumo do projeto e o Manual com os problemas por urgência |
| Arquivos, Diffs e Workbench | 32–36 s | o navegador de arquivos, o diff e o Workbench de duas colunas |
| Agente e painel | 36–41 s | o agente executando a change no chat, e a barra de tarefas da aba Specs avançando ao lado |
| Cartão final | 41–45 s | "tudo sem sair do Claude Code" e `claude plugin marketplace add eusener/ec-studio-claude` |

Cada tomada usa uma captura de D3, com recorte e zoom no que interessa, e uma legenda curta em português. Todos os textos de tela (título do gancho, legendas, cartão final) são propostos no roteiro e só valem depois da aprovação. A única frase já decidida é a da entrevista: "tudo sem sair do Claude Code".

A tomada do agente tem cerca de 5 s e não mostra o chat e o painel inteiros com texto legível ao mesmo tempo: a tela inteira lado a lado entra só como ambiente. O que precisa ser lido vem em dois recortes com zoom, cada um com célula de pelo menos 26 px: a linha do pedido no chat e a barra de tarefas no painel.

Legibilidade (requisito "Legibilidade"): legendas e cartão final com altura de x de pelo menos 22 px no quadro de 1080p; o texto de terminal que precisa ser lido com zoom até a célula ter pelo menos 26 px de altura (as capturas têm células de cerca de 34 px em escala 2, então um recorte de até 1,3× da largura útil já serve). A crítica mede isso nas folhas de contato. Os rótulos dos efeitos sonoros (`HITS`) ficam nas trocas de aba.

### D6. Reprodutibilidade
Ficam commitados:
- `film.json`, `index.html`, `film.js`, `lib/` e `fonts/`;
- `assets/shots/*.png` e o `cenas.json`;
- `docs/`: guia de estilo, roteiro e crítica;
- `beats.json`, o `score.py` (se houver) e o `poster.png`;
- o `demo.sh`, o `capturar.mjs` e o conversor de ANSI.

Ficam no `.gitignore`: `media/out/`, `media/node_modules/` e tudo em `media/lancamento/audio/` menos o `score.py`, porque o `beats.py`, o `sfx.mjs` e o `mix.mjs` geram o áudio de novo.

"Reproduzir" é gerar um `final.mp4` equivalente, não idêntico byte a byte: o Chromium e o ffmpeg podem mudar bits. Vale a mesma duração e formato, o mesmo `beats.json` (a trilha sintetizada usa semente fixa, conferida) e as mesmas tomadas. O `media/README.md` registra a versão da skill `motion-reel` (1.3.0 hoje), do node, do ffmpeg e do `openspec`. Refazer as capturas é outro caminho, também descrito ali: precisa do Claude Code, do `gh` e de um repositório de demonstração novo.

O caminho da skill tem a versão do plugin no nome, então os scripts do `package.json` leem `MOTION_REEL_SKILL` e, sem ela, procuram a skill instalada em `~/.claude/plugins/cache/*/motion-reel/*/skills/motion-reel`. O `media/README.md` diz a ordem dos comandos.

### D7. Ações no GitHub
São quatro, todas externas e cada uma confirmada com o usuário na hora:
1. criar o `eusener/ec-studio-demo` (privado) e as 3 issues; durante a captura, a issue ao vivo da cena de Issues (uma por captura, apagando a anterior numa recaptura) fica coberta pela mesma confirmação;
2. criar a release em `eusener/ec-studio-claude` sobre a tag que já existe da versão mostrada nas capturas (`ec-studio-v0.5.0` hoje), com `gh release create <tag> --verify-tag`, o `final.mp4` anexado e notas em português. A tag não é criada nem movida. O MP4 de 45 s em 1080p60 deve ficar entre 30 e 80 MB, longe do limite de 2 GiB por anexo;
3. o push do commit com o projeto do filme e o README, depois da release;
4. apagar o `eusener/ec-studio-demo`, depois da aprovação do vídeo (`gh repo delete`, com o escopo `delete_repo` conferido antes).

### D8. Pôster no README
O `poster.png` (1920 × 1080, do quadro escolhido no render) fica em `media/lancamento/poster.png`. O README do mod ganha, logo abaixo do título, uma linha `[![Vídeo de lançamento](../../media/lancamento/poster.png)](https://github.com/eusener/ec-studio-claude/releases/tag/ec-studio-v0.5.0)`. A ordem é: release primeiro, README depois. Assim o link nunca aponta para uma release inexistente. Num repositório privado, o GitHub mostra imagens com caminho relativo a quem tem acesso. A conferência é feita depois do push: `gh api` acha o `poster.png` no `main`, o `gh release view` acha a release e o anexo, e o usuário abre o README no navegador para ver o pôster. No plugin instalado a imagem não carrega, o que não afeta nada, porque o painel não lê o README. O `check-docs` lê as seções do README, e a tarefa confere que a linha nova não o quebra.

## Risks / Trade-offs

- **Sequência ANSI que o conversor não entende** (uma variação de cor ou de estilo) → a captura sai com cor errada. Mitigação: comparar cada PNG com a tela do tmux na revisão e cobrir as sequências que o Claude Code usa.
- **O Claude Code mostrar dados da conta na tela** (e-mail, organização, nome do plano no cabeçalho de boas-vindas) → a varredura automática do texto (D3) barra a cena, as cenas recortam só o painel e a área do chat sem cabeçalho, e cada PNG ainda é olhado antes do commit.
- **Ícones Nerd Font** ausentes numa fonte de fallback → o conversor usa só a JetBrainsMono Nerd Font Mono, e a revisão confere os ícones de cada captura.
- **Texto do terminal pequeno no celular** → as tomadas usam zoom de 2× a 3× sobre o trecho e evitam a tela inteira com texto que precisa ser lido; a folha de celular da crítica pega o resto.
- **Repositório de demonstração esquecido no GitHub** → o apagamento é uma tarefa com verificação (`gh repo view` sem resposta), e o `VERIFY.md` registra a existência dele enquanto a tarefa estiver aberta.
- **A crítica é feita pelo próprio autor** → o roteiro de crítica da skill dá o critério, o limite de 6 rodadas evita um laço sem fim, e o usuário aprova o vídeo antes da publicação (tarefa 5.2).
- **A saída do `openspec` mudar com a versão** → as capturas ficam commitadas, então só uma recaptura sente a diferença; o `media/README.md` registra a versão usada.
- **Vídeo numa release de repositório privado** → só quem tem acesso vê. Foi escolha do usuário (INTENT.md).
- **O caminho da skill muda numa atualização do plugin** → os comandos procuram a skill pela variável ou pelo padrão de caminho, não por um caminho fixo.

## Migration Plan

Nada a migrar. O vídeo é aditivo, e desfazer é apagar a release e a linha do README.

## Open Questions

Nenhuma. A tomada do agente no chat, que era a pergunta aberta, foi aprovada pelo usuário (2026-12-19) e está em D3 e D5.
