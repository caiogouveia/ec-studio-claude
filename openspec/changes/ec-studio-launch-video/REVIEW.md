---
change: ec-studio-launch-video
---

# Revisão elephant-goldfish

## Rodada 1 · 2026-12-19

Três goldfish (intenção, lacunas e riscos, executabilidade). 22 apontamentos, consolidados em 17 perguntas.

- [x] **[bloqueante]** (tasks.md 2.2/2.4, design D2) Quem cria a "issue nova" da cena de Issues, e quando?
  - Elephant: o próprio painel, ao vivo na captura. São duas cenas: `a`, texto e Enter mostram o rótulo armado, e o segundo `a` mostra a issue nova na lista. Ela vira a quarta issue do repositório de demonstração. Artefatos atualizados: `design.md` (D2) e `tasks.md` (2.5).
- [x] **[bloqueante]** (tasks.md 2.5/4.2) O repositório de demonstração é apagado antes de uma recaptura pedida pela crítica?
  - Elephant: não. Ele vive até o usuário aprovar o vídeo, e o apagamento passou para a 5.5. Recapturas antes disso usam o mesmo repositório. Artefatos atualizados: `design.md` (D2, D7), `tasks.md` (5.5) e `INTENT.md` (premissas).
- [x] **[bloqueante]** (design D7, tasks 2.5) O que acontece se o trabalho parar entre criar e apagar o repositório, e o escopo `delete_repo` é suposição?
  - Elephant: o `VERIFY.md` registra a existência do repositório desde a criação (2.2), e a tarefa de apagar continua aberta até ser feita. A 5.5 confere o escopo no `gh auth status` antes de apagar e confirma depois com o `gh repo view`. Artefatos atualizados: `design.md` (D2) e `tasks.md` (2.2, 5.5).
- [x] **[bloqueante]** (design D8, tasks 5.3/5.4) O README com o link é commitado antes de a release existir? A imagem relativa aparece num repositório privado?
  - Elephant: a ordem foi invertida: a release vem primeiro (5.3), e o README e o push depois (5.4). O GitHub mostra imagens relativas a quem tem acesso a um repositório privado. A conferência usa o `gh api` (pôster no `main`), o `gh release view` e uma confirmação do usuário no navegador. Artefatos atualizados: `design.md` (D8), `specs/studio-distribution/spec.md` (release antes do link) e `tasks.md` (5.3, 5.4).
- [x] **[importante]** (tasks.md 5.1, spec "Formato do vídeo") A medição de −14 LUFS fala em "quadro", e o −1 dBTP não é medido.
  - Elephant: agora a medição é `ffmpeg -af ebur128=peak=true`, com o integrado entre −15 e −13 LUFS e o pico verdadeiro até −1 dBTP. Artefatos atualizados: a spec (cenário "Medir o áudio"), `tasks.md` (5.1) e `INTENT.md` (critério).
- [x] **[importante]** (INTENT, spec) "Legível em tamanho de celular" não tem limiar.
  - Elephant: novo requisito "Legibilidade". A altura de x das legendas e do cartão final é de pelo menos 22 px no quadro de 1080p, e o texto de terminal que precisa ser lido tem célula de pelo menos 26 px, medidos na crítica. Artefatos atualizados: a spec, `design.md` (D5), `tasks.md` (4.2) e `INTENT.md`.
- [x] **[importante]** (spec "Conteúdo e mensagem", tasks 4.1) Nada verifica que as quatro áreas e o cartão final de 1,5 s aparecem, nem que o texto é o aprovado e em português.
  - Elephant: o requisito agora traz o cartão final de pelo menos 1,5 s e os textos do roteiro aprovado. A 4.1 pede uma tabela em `critique.md` com o tempo e o quadro de cada área, do agente e do cartão final. Artefatos atualizados: a spec e `tasks.md` (4.1).
- [x] **[importante]** (design D3, spec "Capturas sem dados pessoais") A ausência de dados pessoais depende só de olhar os PNG.
  - Elephant: agora há uma varredura automática do texto puro de cada tela, que procura e-mail, `/home/`, `hostname`, o usuário do sistema e o nome e o e-mail do `git config`. Os padrões são lidos na hora, nunca gravados, e uma ocorrência barra a cena. O tmux roda sem barra de status, e o Claude Code com um `--settings` sem a linha de status do usuário. Artefatos atualizados: a spec (cenário "Varredura acha um e-mail"), `design.md` (D3, riscos) e `tasks.md` (2.4, 2.5).
- [x] **[importante]** (INTENT, design) Qual versão do ec-studio é capturada, e a release usa a tag existente ou cria uma?
  - Elephant: as capturas usam o ec-studio instalado pelo marketplace, e o cabeçalho do painel mostra a versão. A release usa a tag que já existe dessa versão (`--verify-tag`), sem criar nem mover tag. Artefatos atualizados: `design.md` (D3, D7), `tasks.md` (2.5, 5.3) e `INTENT.md`.
- [x] **[importante]** (spec "Crítica antes da entrega") Quem dá as notas, e o que acontece se não chegarem a 8?
  - Elephant: o agente dá as notas, com o roteiro de crítica da skill, e vale a última rodada. O limite é de 6 rodadas, e depois disso o usuário recebe as notas e os problemas que restam. O usuário dá a palavra final (5.2). Artefatos atualizados: a spec (cenário "Notas que não chegam a 8"), `design.md` (riscos) e `tasks.md` (4.2, 5.2).
- [x] **[importante]** (spec "Reprodutível") "O mesmo `final.mp4`" promete mais que o cenário testa, e a versão da skill não está fixada.
  - Elephant: o requisito agora pede um MP4 equivalente (mesma duração, formato, `beats.json` e tomadas, sem igualdade byte a byte), com a versão da skill registrada. A trilha usa semente fixa, conferida na 3.2. Refazer as capturas é outro caminho, documentado no `media/README.md`. Artefatos atualizados: a spec, `design.md` (D6) e `tasks.md` (3.2, 5.4, 5.6).
- [x] **[importante]** (design D4, tasks 1.2) Licença da Nerd Font, `opentype.js` fora do `package.json`, e pré-requisitos (tmux, `openspec`, `gh`) só no proposal.
  - Elephant: as fontes vão com os arquivos de licença e o `LICENSE` do Nerd Fonts, e o `opentype.js` entrou no `package.json`. Os pré-requisitos foram para o INTENT.md, com a versão da skill. Artefatos atualizados: `design.md` (D4), `tasks.md` (1.1, 1.2) e `INTENT.md`.
- [x] **[importante]** (design, Open Questions) A tomada do agente no chat fica sem decisão.
  - Elephant: perguntei ao usuário, e ele aprovou uma tomada do agente executando uma change, com o painel mostrando o progresso ao lado. Artefatos atualizados: `INTENT.md`, `proposal.md`, a spec, `design.md` (D3, D5) e `tasks.md` (2.6).
- [x] **[menor]** (design D5) O título do gancho "seu IDE dentro do Claude Code" não foi aprovado.
  - Elephant: ele saiu. Todos os textos de tela são propostos no roteiro e só valem depois da aprovação, e a única frase fixa é a da entrevista. Artefatos atualizados: `design.md` (D5), a spec e `tasks.md` (3.3).
- [x] **[menor]** (design D6) O `.gitignore` só cobria `*.wav`.
  - Elephant: agora ignora toda a pasta de áudio, menos o `score.py`. As folhas de contato e os quadros ficam em `media/out/`, que também é ignorada. Artefatos atualizados: `design.md` (D6) e `tasks.md` (1.1).
- [x] **[menor]** (tasks 5.6) `$CLAUDE_JOB_DIR` não está definido nos artefatos.
  - Elephant: o termo saiu, e o tasks.md define "pasta temporária" no topo. Artefato atualizado: `tasks.md`.
- [x] **[menor]** (design D2) A saída do `openspec` muda com a versão?
  - Elephant: pode mudar, mas as capturas ficam commitadas, então só uma recaptura sente a diferença. O `media/README.md` registra a versão. Artefatos atualizados: `design.md` (riscos) e `tasks.md` (5.4).

## Rodada 2 · 2026-12-19

Um goldfish de verificação. As 17 respostas da rodada 1 estão nos artefatos, e ele trouxe 8 pontos novos.

- [x] **[importante]** (design D3) O usuário do sistema é `eusener`, o mesmo nome da conta permitida. A varredura barraria `eusener/ec-studio-demo`?
  - Elephant: não barra. A varredura primeiro tira do texto as ocorrências permitidas (`eusener/ec-studio-demo` e `eusener/ec-studio-claude`) e só então procura o nome solto. Artefatos atualizados: `design.md` (D3) e `tasks.md` (2.4, com um caso de teste).
- [x] **[importante]** (design D7, tasks 2.2/2.5) A issue ao vivo não tem confirmação, e as recapturas mudam a numeração.
  - Elephant: a confirmação da 2.2 cobre a issue ao vivo. Numa recaptura, a issue ao vivo anterior é apagada primeiro. O número da nova muda, porque o GitHub não reaproveita números, e o roteiro não depende dele. Artefatos atualizados: `design.md` (D2, D7) e `tasks.md` (2.2).
- [x] **[importante]** (design D3, tasks 2.5/2.6) O agente muda o projeto. Qual a ordem, e o que acontece se a tomada sair ruim?
  - Elephant: a tomada do agente é a última cena capturada, num projeto remontado pelo `demo.sh`, que roda de novo antes de qualquer outra recaptura. Uma tomada ruim é refeita do zero, no máximo 3 vezes, e depois o usuário escolhe. Artefatos atualizados: `design.md` (D3) e `tasks.md` (2.6).
- [x] **[importante]** (design D5, spec "Legibilidade") A tomada do agente cabe em 3 s com o texto legível?
  - Elephant: ela passou a ter cerca de 5 s (36–41 s), e o cartão final ficou com 4 s. A tela lado a lado é só ambiente. O que precisa ser lido (o pedido no chat e a barra de tarefas) vem em dois recortes com zoom, cada um com célula de pelo menos 26 px. Artefato atualizado: `design.md` (D5).
- [x] **[menor]** (tasks.md) Onde fica o `VERIFY.md`, e quem o cria?
  - Elephant: fica na pasta da change e é criado na 2.2. Artefato atualizado: `tasks.md` (2.2).
- [x] **[menor]** (tasks 2.1/2.2) De onde vem o número da issue citada no INTENT.md da `add-export`, se o `demo.sh` roda antes das issues?
  - Elephant: é fixo, `issues: [1]`. As 3 issues são criadas em ordem num repositório novo, e a citada é a #1. Artefatos atualizados: `design.md` (D2) e `tasks.md` (2.2).
- [x] **[menor]** (spec "Capturas sem dados pessoais") A spec dá a entender que a varredura cobre tudo.
  - Elephant: a spec agora lista os padrões da varredura e diz que o plano, a organização e as conversas são conferidos pelo recorte e pela revisão visual de cada PNG. Artefatos atualizados: a spec e `design.md` (D3).
- [x] **[menor]** (tasks 5.3) A existência da tag só é descoberta no fim.
  - Elephant: a 2.5 confere antes de capturar que a versão instalada é a de uma tag que existe no remoto. Artefato atualizado: `tasks.md` (2.5).
