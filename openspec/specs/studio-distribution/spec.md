# studio-distribution Specification

## Purpose

Define como o ec-studio aparece para a pessoa e para o Claude Code: nome do plugin, marketplace, repositório, comandos, publicação e atualização. Define também como uma máquina com `ec-ide` e/ou `ec-spec` passa para o ec-studio sem painéis nem atalhos duplicados.

## Requirements

### Requirement: Nome, marketplace e repositório
O mod SHALL se chamar `ec-studio` e ser publicado pelo marketplace `ec-studio` a partir do repositório privado `eusener/ec-studio-claude`, com instalação `ec-studio@ec-studio`. O título do painel, a linha do painel recolhido e a aba da doca MUST mostrar `ec-studio`. O mod MUST NOT usar o prefixo `claude-`.

#### Scenario: Repositório privado sem credencial
- **WHEN** a máquina não tem credencial git para o `github.com`
- **THEN** a instalação falha, e o README do ec-studio indica `gh auth login` e `gh auth setup-git` antes de instalar

#### Scenario: Instalação limpa
- **WHEN** a pessoa roda `claude plugin install ec-studio --marketplace eusener/ec-studio-claude` numa máquina sem os mods antigos
- **THEN** o plugin `ec-studio@ec-studio` fica instalado, e a régua do painel mostra `── ec-studio v<versão>`

### Requirement: Comandos de barra
O mod SHALL registrar `/ec-studio` (abre ou fecha o painel), `/ec-workbench` (abre ou fecha o Workbench, com o atalho `/ec-wb`) e `/ec-projeto` (resumo do projeto no chat). Os comandos `/ec-sidebar` e `/ec-spec` MUST NOT ser registrados pelo ec-studio.

#### Scenario: Abrir o painel pelo comando
- **WHEN** a pessoa roda `/ec-studio` com o painel fechado
- **THEN** o painel abre na última aba usada

### Requirement: Funciona sozinho
O ec-studio SHALL funcionar com só ele instalado: todas as abas, as skills e o agente revisor. Ele MUST NOT ler arquivos, estado ou o `ui-kit` de `ec-ide` ou `ec-spec`.

#### Scenario: Sem mods antigos
- **WHEN** só o ec-studio está instalado
- **THEN** as 5 abas, `ec-studio:intent`, `ec-studio:review` e `ec-studio:goldfish` funcionam

### Requirement: Convivência detectada com os mods antigos
Quando `ec-ide` ou `ec-spec` também estiverem ativos na sessão, o ec-studio SHALL mostrar uma vez por sessão um aviso com o nome do mod antigo e o comando de migração. O ec-studio MUST continuar funcionando.

#### Scenario: ec-spec ainda instalado
- **WHEN** a sessão começa com `ec-studio` e `ec-spec` ativos
- **THEN** um aviso diz que o `ec-spec` foi substituído pelo ec-studio, que os atalhos `ctrl+x` e as extensões das skills `openspec-*` estão duplicados enquanto os dois convivem, e mostra `scripts/update.sh --migrate`

### Requirement: Migração dos mods antigos
O `scripts/update.sh --migrate` SHALL, numa máquina com `ec-ide@ec-ide` e/ou `ec-spec@ec-spec`, fazer o seguinte, nesta ordem:
1. instalar o `ec-studio@ec-studio`;
2. só se a instalação der certo, desinstalar os mods antigos e remover os marketplaces deles;
3. tirar do `~/.claude/keybindings.json` os atalhos dos mods antigos e juntar os do ec-studio.

Cada passo confere o estado antes de agir, e rodar de novo MUST NOT mudar nada.

#### Scenario: Máquina com os dois mods
- **WHEN** a pessoa roda `scripts/update.sh --migrate` com `ec-ide` e `ec-spec` instalados
- **THEN** só o `ec-studio` fica instalado, os atalhos passam ao mapa do ec-studio, e o arquivo anterior fica num `keybindings.json.<data>.bak`

#### Scenario: Falha na instalação
- **WHEN** a instalação do `ec-studio` falha (sem credencial git, por exemplo)
- **THEN** o script para com o erro, os mods antigos continuam instalados, e `keybindings.json` não muda

#### Scenario: Pares herdados ficam
- **WHEN** o `--prune` roda depois que os atalhos do ec-studio foram juntados
- **THEN** os acordes `ctrl+x 0`–`6` do ec-studio continuam, e só os pares exclusivos dos mods antigos saem

#### Scenario: Atalho antigo personalizado
- **WHEN** a pessoa mudou a ação de um dos atalhos do `ec-spec`
- **THEN** o script só remove os pares tecla e ação iguais aos que o mod antigo instalava, e avisa os que deixou

#### Scenario: Backup preservado
- **WHEN** a migração roda duas vezes e a segunda muda o `keybindings.json`
- **THEN** cada execução grava um `.bak` com data e hora, sem sobrescrever o anterior

#### Scenario: Migração repetida
- **WHEN** a migração já foi feita e a pessoa roda o comando de novo
- **THEN** o script diz que não há nada a migrar e não altera arquivos

### Requirement: Aviso de obsolescência nos mods antigos
Depois do primeiro release do ec-studio, os READMEs de `eusener/ec-ide` e `eusener/ec-spec` SHALL abrir com um aviso de que o mod foi substituído pelo ec-studio. O aviso traz o link do repositório novo e o comando de migração. Ele entra por um commit direto no `main` de cada repositório, só com o README, e o código dos mods antigos não muda.

#### Scenario: Leitura do README antigo
- **WHEN** alguém abre o README do ec-spec
- **THEN** a primeira seção aponta para `eusener/ec-studio-claude` e para `scripts/update.sh --migrate`

### Requirement: Publicação
O `scripts/release.sh` SHALL fazer o seguinte, nesta ordem:
- validar o plugin e rodar os testes;
- subir a versão em `plugin.json`;
- commitar e criar a tag `ec-studio-v<versão>`;
- fazer o push e atualizar a cópia instalada;
- criar a página de release da tag no provedor do `origin`, pelo CLI dele (`gh` no GitHub, `glab` no GitLab, `tea` no Gitea e no Forgejo), com o título `ec-studio v<versão>` e, como notas, a lista dos assuntos dos commits que mexeram no mod desde a tag anterior.

Ele só roda no branch `main` e MUST parar, antes de mexer na versão, se a validação ou os testes falharem. O provedor do `origin` segue a regra do painel, sem perguntar: `github.com` e `gitlab.com` pelo host; outro host pela variável `EC_FORGE` (`gitlab` ou `gitea`), se definida, e senão pelo login em só um dos CLIs. Se o provedor não for reconhecido (sem login, ou com login nos dois CLIs e sem `EC_FORGE`), se o CLI faltar, se a release já existir ou se a criação da página falhar, o script MUST avisar com a causa e o comando para criar a página à mão, e terminar com sucesso: a tag já está publicada.

#### Scenario: Teste falhando
- **WHEN** um teste falha durante `scripts/release.sh`
- **THEN** o script para sem alterar `plugin.json`, sem commitar e sem criar tag

#### Scenario: Release no GitLab
- **WHEN** o `origin` é do `gitlab.com`, o `glab` está logado, e a release `0.9.2` é publicada
- **THEN** depois do push, o script cria a release `ec-studio-v0.9.2` pelo `glab`, com os assuntos dos commits desde `ec-studio-v0.9.1` como notas

#### Scenario: Sem o CLI do provedor
- **WHEN** o `origin` é de um Gitea e o `tea` não está instalado
- **THEN** a tag é publicada, o script avisa que a página de release não foi criada porque falta o `tea`, mostra o comando para criá-la, e sai com 0

#### Scenario: Primeira release do mod
- **WHEN** não existe tag `ec-studio-v*` anterior
- **THEN** as notas trazem os commits que mexeram no mod até a tag nova

#### Scenario: Release já existente
- **WHEN** a página da release `ec-studio-v0.9.2` já existe no provedor
- **THEN** o script avisa que a release já existe e sai com 0, sem alterá-la

#### Scenario: Host desconhecido
- **WHEN** o `origin` é `git.empresa.com`, com login no `glab` e no `tea`, e `EC_FORGE` não está definida
- **THEN** a tag é publicada, o script avisa que não sabe o tipo do host, sugere `EC_FORGE=gitlab` ou `EC_FORGE=gitea`, e sai com 0

#### Scenario: Host próprio com EC_FORGE
- **WHEN** o `origin` é `git.empresa.com` e `EC_FORGE=gitea`
- **THEN** o script cria a página da release pelo `tea`

### Requirement: Estado de sessão próprio
O mod SHALL guardar o estado de sessão só sob a chave `ec-studio` e o modo no arquivo `$XDG_RUNTIME_DIR/claude-mods/<sessão>/ec-studio.mode`. Os valores guardados por `ec-ide` e `ec-spec` MUST NOT ser lidos.

#### Scenario: Arquivo de modo
- **WHEN** o painel entra em CODE
- **THEN** o arquivo `ec-studio.mode` da sessão passa a conter `CODE`

### Requirement: Vídeo de lançamento no README
O README do mod SHALL mostrar, logo depois do título, o pôster do vídeo de lançamento. O pôster MUST ser uma imagem commitada no repositório e MUST levar ao vídeo anexado à release do GitHub em `eusener/ec-studio-claude`. A release MUST existir antes de o README com o link ser enviado ao GitHub, para o link nunca apontar para uma release inexistente.

#### Scenario: Abrir o README no GitHub
- **WHEN** alguém com acesso ao repositório abre o README do mod no GitHub
- **THEN** vê o pôster logo abaixo do título, e o clique abre a release com o `final.mp4`
