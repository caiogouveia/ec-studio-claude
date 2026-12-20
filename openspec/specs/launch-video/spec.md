# launch-video Specification

## Purpose

O vídeo de lançamento do ec-studio: o filme curto que mostra o painel real em uso e a vantagem de ter Git, OpenSpec, issues e o manual sem sair do Claude Code. Inclui como ele é produzido de forma reproduzível a partir do código no repositório.

## Requirements

### Requirement: Formato do vídeo
O vídeo de lançamento SHALL ter 45 s (±0,5 s), em 16:9 a 1920 × 1080, a 60 fps, em H.264 yuv420p. O áudio MUST estar masterizado a −14 LUFS integrados e −1 dBTP.

#### Scenario: Conferir o arquivo final
- **WHEN** o `ffprobe` lê o `final.mp4`
- **THEN** ele informa duração entre 44,5 e 45,5 s, 1920 × 1080, 60 fps, `yuv420p` e uma faixa de áudio

#### Scenario: Medir o áudio
- **WHEN** o filtro `ebur128` do ffmpeg, com o pico verdadeiro ligado, mede o áudio do `final.mp4`
- **THEN** o loudness integrado fica entre −15 e −13 LUFS, e o pico verdadeiro não passa de −1 dBTP

### Requirement: Conteúdo e mensagem
O vídeo SHALL mostrar quatro áreas do painel: Git; Specs e Issues; Projeto e Manual; Arquivos, Diffs e Workbench. A mensagem principal SHALL ser que tudo acontece sem sair do Claude Code. Todo texto em tela SHALL estar em português, e não há locução. Os textos de tela (legendas, título do gancho, cartão final) SHALL ser os do roteiro aprovado.

#### Scenario: As quatro áreas aparecem
- **WHEN** a folha de contato do vídeo é revisada quadro a quadro
- **THEN** cada uma das quatro áreas aparece em pelo menos uma tomada com a captura dela

### Requirement: Cartão final
O vídeo MUST terminar com um cartão final parado de pelo menos 1,5 s, com a mensagem "tudo sem sair do Claude Code" e os dois comandos de instalação: `claude plugin marketplace add eusener/ec-studio-claude` e `claude plugin install ec-studio@ec-studio`.

#### Scenario: Cartão final
- **WHEN** o vídeo chega aos últimos segundos
- **THEN** a mensagem "tudo sem sair do Claude Code" e os dois comandos de instalação ficam juntos na tela, parados e legíveis, por pelo menos 1,5 s antes do fim

### Requirement: Tomada do agente
O vídeo SHALL ter uma tomada do agente trabalhando no chat, numa conversa real no projeto de demonstração, com o painel mostrando o efeito ao lado.

#### Scenario: Agente e painel juntos
- **WHEN** a tomada do agente passa
- **THEN** o chat mostra o pedido e o trabalho do agente, e o painel ao lado mostra o efeito (por exemplo, a barra de tarefas da change avançando)

### Requirement: Legibilidade
Todo texto que o espectador precisa ler SHALL ter, no quadro de 1920 × 1080, altura de x de pelo menos 22 px nas legendas e no cartão final. O texto de terminal que precisa ser lido SHALL aparecer com zoom que deixe cada célula com pelo menos 26 px de altura. O texto que só ambienta (a tela inteira ao fundo) MAY ficar menor.

#### Scenario: Tecla do rodapé destacada
- **WHEN** uma legenda aponta para `a: nova issue` no rodapé do painel
- **THEN** a tomada aproxima o rodapé até a célula ter pelo menos 26 px de altura no quadro

### Requirement: Só telas reais do painel
Toda tela do ec-studio no vídeo SHALL vir de uma captura real do painel numa sessão do Claude Code com o mod publicado. O vídeo MUST NOT conter mockups, telas redesenhadas nem textos de interface inventados. Recortar, enquadrar, mascarar e mover as capturas é permitido.

#### Scenario: Tomada que pede uma tela inexistente
- **WHEN** o roteiro pede uma tela que o painel não mostra
- **THEN** a tomada muda para usar uma tela que existe, e nenhuma tela é desenhada à mão

### Requirement: Capturas sem dados pessoais
As capturas SHALL ser feitas num projeto de demonstração criado para isso. Elas MUST NOT mostrar arquivos, caminhos, e-mails, tokens, sessões, conversas, plano ou organização da conta, nome da máquina ou repositórios do usuário além do nome da conta `eusener`, que é o autor público do plugin, e do repositório de demonstração.

#### Scenario: Caminho da pasta pessoal
- **WHEN** uma captura mostra um caminho absoluto
- **THEN** o caminho é o do projeto de demonstração, sem `/home/<usuário>` nem o diretório de trabalho de uma sessão

### Requirement: Varredura das capturas
Toda captura SHALL passar por uma varredura automática do texto da tela antes de virar PNG, procurando e-mails, `/home/`, o nome da máquina, o usuário do sistema e o nome e o e-mail do `git config`. Uma captura com ocorrência MUST NOT ser gravada.

#### Scenario: Nome da conta permitido
- **WHEN** a tela mostra `eusener/ec-studio-demo` e o usuário do sistema também se chama `eusener`
- **THEN** a varredura ignora essa ocorrência permitida e a cena é gravada

#### Scenario: Varredura acha um e-mail
- **WHEN** o texto de uma tela capturada contém um endereço de e-mail, `/home/`, o nome da máquina ou o nome e o e-mail do `git config` do usuário
- **THEN** a captura falha com a ocorrência, e nenhum PNG dessa cena é gravado

### Requirement: Revisão visual das capturas
O que a varredura não cobre por não ter padrão fixo (plano, organização e conversas da conta) SHALL ser conferido pelo recorte das cenas e pela revisão visual de cada PNG antes do commit.

#### Scenario: Cabeçalho da conta na cena
- **WHEN** um PNG mostra o cabeçalho de boas-vindas do Claude Code com o nome do plano
- **THEN** a cena é recortada sem o cabeçalho e capturada de novo antes do commit

### Requirement: Roteiro aprovado antes da animação
O roteiro (lista de tomadas sobre a grade de batidas) SHALL ser mostrado ao usuário e aprovado antes de qualquer animação ser construída. Mudanças pedidas pelo usuário MUST ser feitas no roteiro e aprovadas de novo.

#### Scenario: Usuário pede outra ordem
- **WHEN** o usuário pede que a aba Git venha depois de Specs
- **THEN** o roteiro é reescrito e mostrado de novo, e só a versão aprovada é animada

### Requirement: Crítica antes da entrega
Antes de mostrar o vídeo ao usuário, o filme SHALL passar por pelo menos 3 rodadas de crítica feitas pelo agente com o roteiro de crítica da skill. As rodadas avaliam de 1 a 10: impacto inicial, legibilidade em tamanho de celular, qualidade do movimento, variedade, fidelidade à identidade do painel e sincronia do som. Cada rodada corrige os três piores problemas.

#### Scenario: Texto ilegível no celular
- **WHEN** a folha em tamanho de celular mostra uma tecla do rodapé ilegível numa tomada
- **THEN** a tomada recebe zoom ou recorte maior antes da entrega

### Requirement: Fim da crítica
A crítica SHALL terminar quando, na última rodada, todas as notas forem 8 ou mais. Se isso não acontecer em 6 rodadas, ela MUST parar e levar ao usuário as notas e os problemas que restam. O usuário dá a palavra final sobre o vídeo.

#### Scenario: Notas que não chegam a 8
- **WHEN** a sexta rodada ainda tem uma nota abaixo de 8
- **THEN** a crítica para, e o usuário recebe o vídeo, as notas e os problemas que restam para decidir

### Requirement: Reprodutível a partir do repositório
O que gera o vídeo SHALL estar commitado: o código do filme, os documentos, as capturas, o script de captura, a grade de batidas, as fontes com as licenças e o pôster. O que é gerado (vídeos, quadros, folhas de contato, áudio, dependências) MUST ficar fora do git.

#### Scenario: Nada gerado no git
- **WHEN** o `git status` roda depois de um render completo
- **THEN** nenhum vídeo, quadro, folha de contato, áudio ou `node_modules` aparece para commitar

### Requirement: Render equivalente
Com as dependências instaladas e a mesma versão da skill `motion-reel` (registrada no projeto), os comandos registrados SHALL gerar um `final.mp4` equivalente: mesma duração, formato, roteiro, grade de batidas e imagens, sem exigir igualdade byte a byte.

#### Scenario: Clone limpo
- **WHEN** alguém clona o repositório, instala as dependências da pasta do filme e roda os comandos de render e mix
- **THEN** obtém um `final.mp4` com a mesma duração e formato, o `beats.json` igual ao commitado e as mesmas tomadas, sem refazer as capturas

### Requirement: Recaptura documentada
Refazer as capturas SHALL ser um caminho à parte da reprodução, descrito no `media/README.md`. Ele precisa do Claude Code com o ec-studio, do `gh` e de um repositório de demonstração novo.

#### Scenario: Recapturar depois de uma versão nova
- **WHEN** alguém quer o vídeo com as telas de uma versão nova do ec-studio
- **THEN** o `media/README.md` diz como montar o projeto de demonstração, criar o repositório temporário e rodar a captura
