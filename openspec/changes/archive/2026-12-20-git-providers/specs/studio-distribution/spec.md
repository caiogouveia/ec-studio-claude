## MODIFIED Requirements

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
