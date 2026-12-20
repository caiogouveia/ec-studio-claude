## ADDED Requirements

### Requirement: Provedor do repositório
O painel SHALL descobrir o provedor das issues pelo host da URL do remoto das issues (requisito "Remoto das issues"):
- `github.com` é GitHub, atendido pelo `gh`;
- `gitlab.com` é GitLab, atendido pelo `glab`;
- outro host é o tipo que a pessoa escolheu para ele no projeto, se houver escolha; senão, GitLab se a pessoa tem login nele só no `glab`, e Gitea se tem login nele só no `tea` (o Forgejo conta como Gitea);
- um host que não cai em nenhum desses segue o requisito "Tipo de um host desconhecido".

O provedor e o host aparecem no topo da sub-aba, junto do nome do repositório.

#### Scenario: GitLab na nuvem
- **WHEN** o `origin` é `git@gitlab.com:acme/app.git`
- **THEN** a sub-aba usa o `glab` e mostra `GitLab · acme/app` no topo

#### Scenario: Gitea próprio com login no tea
- **WHEN** o `origin` é `https://git.empresa.com/acme/app.git` e o `tea` tem um login em `https://git.empresa.com`
- **THEN** a sub-aba usa o `tea` e mostra `Gitea · acme/app`, sem perguntar o tipo

#### Scenario: Host em dois CLIs
- **WHEN** o host do `origin` tem login no `glab` e no `tea`, e o projeto ainda não tem escolha para esse host
- **THEN** o painel segue "Tipo de um host desconhecido" e pergunta o tipo

#### Scenario: Login em outro host
- **WHEN** o `origin` é `git.empresa.com` e o `glab` só tem login em `gitlab.com`
- **THEN** o host não conta como GitLab por causa desse login, e o painel segue "Tipo de um host desconhecido"

### Requirement: Tipo de um host desconhecido
Quando o host do remoto não é reconhecido, a sub-aba SHALL mostrar a pergunta com duas linhas, GitLab e Gitea/Forgejo, escolhidas com `j`/`k` e `l` (ou clique), e guardar a escolha para aquele host, por projeto, entre sessões. A tecla `p` da sub-aba reabre a pergunta, para trocar a resposta. Enquanto não houver resposta, nenhuma consulta de issues é feita e as outras sub-abas funcionam normalmente.

#### Scenario: Primeira vez num host próprio
- **WHEN** o `origin` é `https://code.acme.dev/x/y.git`, que nenhum CLI conhece, e a pessoa tecla a opção Gitea
- **THEN** a sub-aba passa a usar o `tea` para `code.acme.dev`, e no próximo início de sessão nesse projeto não pergunta de novo

#### Scenario: Escolha errada
- **WHEN** a pessoa escolheu GitLab para um host que é Gitea, e o `glab` falha
- **THEN** a sub-aba mostra o erro do `glab` e a tecla de trocar o tipo do host

### Requirement: Remoto das issues
O remoto das issues SHALL ser, nesta ordem: o que a pessoa escolheu para o projeto; o `origin`; o único remoto, se só houver um. Quando o repositório tem mais de um remoto, a sub-aba SHALL mostrar o remoto em uso e a tecla `t`, que lista os remotos do repositório para escolher um com `j`/`k` e `l`. O provedor do remoto escolhido é detectado só depois da escolha; um host desconhecido leva à pergunta do tipo. A escolha é guardada por projeto, entre sessões. Um remoto escolhido que deixou de existir volta à regra padrão, com aviso.

#### Scenario: Espelho no GitHub
- **WHEN** o `origin` está num Gitea e o remoto `github` aponta para o GitHub, e a pessoa escolhe `github`
- **THEN** a sub-aba lista as issues do GitHub e, depois de reiniciar a sessão, continua no `github`

#### Scenario: Remoto escolhido removido
- **WHEN** a pessoa tinha escolhido o remoto `github` e ele foi removido com `git remote remove github`
- **THEN** a sub-aba volta ao `origin` e diz que o remoto `github` não existe mais

### Requirement: Equivalência nos provedores
Os demais requisitos desta capability que citam o GitHub, o `gh` ou um comando do `gh` SHALL valer para o provedor do repositório, com o CLI dele: GitHub com `gh`, GitLab com `glab`, Gitea e Forgejo com `tea`. Isso inclui listar, ler, abrir no navegador, comentar, criar e fechar issues, a busca da issue recém-criada contra duplicata, os rótulos `manual-tecnico` e de urgência, as ligações dos problemas do manual e o fechar com comentário ao arquivar. O número da issue é o número que o provedor mostra na página dela (no GitLab, o `iid` do projeto). Uma operação que o CLI não oferece como comando MUST ser feita pelo subcomando `api` do próprio CLI (`gh api`, `glab api`, `tea api`), com o login dele. Se nem isso existir na versão instalada, ela MUST aparecer como indisponível naquele provedor, com o motivo, em vez de falhar em silêncio. Sem a busca da issue recém-criada, o painel MUST NOT criar issues de problemas do manual nem em lote naquele provedor, para nunca duplicar.

#### Scenario: Problema do manual no GitLab
- **WHEN** o repositório é do GitLab, o rótulo `Alta` não existe, e a pessoa cria a issue de um problema `Alta` do manual
- **THEN** o painel cria os rótulos `manual-tecnico` e `Alta` pelo `glab` e cria a issue com os dois, com a marca do problema no corpo

#### Scenario: Fechar ao arquivar no Gitea
- **WHEN** o repositório é de um Gitea, a change `x` com `issues: [12]` foi arquivada, e a pessoa fecha a #12 pelo aviso
- **THEN** o `tea` comenta `Resolvida pela change OpenSpec \`x\`` na #12 e a fecha

#### Scenario: Comando ausente feito pela api do CLI
- **WHEN** a versão instalada do `tea` não tem o comando de criar rótulo, mas tem `tea api`
- **THEN** o painel cria o rótulo pelo `tea api` e segue com a issue

#### Scenario: Operação sem suporte
- **WHEN** a versão instalada do `tea` não tem o comando de criar rótulo nem `tea api`
- **THEN** o painel não cria rótulo nem issue: sem `tea api` ele não lê o repositório, e a sub-aba diz que o `tea` instalado não tem `tea api` e sugere atualizá-lo

#### Scenario: Sem busca não cria em lote
- **WHEN** o CLI do provedor não consegue buscar issues, nem pela `api` (um `tea` sem `tea api`)
- **THEN** a sub-aba diz que o CLI não lista issues nem confere duplicatas, não oferece a lista de problemas nem o lote, e a tecla de nova issue não cria nada

#### Scenario: Change ligada a issue do GitLab
- **WHEN** o repositório é do GitLab e a change `y` tem `issues: [4]`, com a issue 4 aberta
- **THEN** a sub-aba Issues mostra a #4 ligada à change `y`, como no GitHub

#### Scenario: Estado guardado da versão anterior
- **WHEN** a sessão tinha a lista de issues guardada pela versão anterior do painel e o painel é recarregado
- **THEN** a lista guardada é descartada e relida do provedor, sem erro

## MODIFIED Requirements

### Requirement: Repositório das issues
O repositório SHALL ser o do remoto das issues (requisito "Remoto das issues"), no provedor dele (requisito "Provedor do repositório"). No GitHub, vale ainda o `gh repo set-default`, que tem precedência sobre o remoto. O topo da sub-aba mostra o provedor e o nome do repositório (`<dono>/<repo>`, ou `<grupo>/<subgrupo>/<projeto>` no GitLab).

#### Scenario: Fork com default definido
- **WHEN** a pasta é um fork no GitHub e `gh repo set-default` aponta para o repositório original
- **THEN** a sub-aba lista as issues do repositório original e mostra o nome dele no topo

#### Scenario: Subgrupo do GitLab
- **WHEN** o `origin` é `git@gitlab.com:acme/web/app.git`
- **THEN** o topo mostra `GitLab · acme/web/app`

### Requirement: Fonte das issues é o gh do usuário
O painel MUST obter e alterar as issues só pelo CLI do provedor (`gh`, `glab` ou `tea`), com a autenticação que a pessoa já tem nele. Ele MUST NOT pedir, guardar ou ler tokens próprios, nem chamar a API do provedor por conta própria. As consultas MUST rodar fora do caminho de desenho do painel e trazer no máximo 1000 issues, pedindo 1001 para saber se há mais. Quando há mais, o painel fica com as 1000 que o CLI devolve primeiro, que são as criadas mais recentemente, ordena só essas pela urgência, e a lista avisa que está cortada. Issues mais antigas, de qualquer urgência, podem ficar fora; o aviso leva ao navegador, onde estão todas. Uma consulta que falha ou passa do tempo limite segue o requisito "Estados sem acesso ao GitHub": a lista anterior continua à mostra, com o erro.

#### Scenario: Mais de 1000 issues
- **WHEN** o repositório tem mais de 1000 issues abertas
- **THEN** a sub-aba mostra as 1000 criadas mais recentemente, agrupadas pela urgência, e, depois da última issue, a linha `mostrando 1000 de mais de 1000 · o abrir no navegador`; uma issue `Crítica` mais antiga que essas 1000 não aparece

#### Scenario: Exatamente 1000 issues
- **WHEN** o repositório tem 1000 issues abertas
- **THEN** a sub-aba lista as 1000 e não mostra o aviso de lista cortada

#### Scenario: Mais de 100 issues
- **WHEN** o repositório tem 170 issues abertas
- **THEN** a sub-aba lista as 170 e não mostra o aviso de lista cortada

#### Scenario: Mesma lista no GitLab
- **WHEN** o repositório é do GitLab e tem 170 issues abertas
- **THEN** o `glab` traz as 170, e a sub-aba as agrupa pela urgência como no GitHub

### Requirement: Estados sem acesso ao GitHub
Quando as issues não podem ser lidas, a sub-aba SHALL dizer a causa e a ação sugerida, nomeando o CLI e o host do provedor, sem afetar as outras sub-abas da aba Specs. As causas são:
- CLI do provedor não instalado (`gh`, `glab` ou `tea`);
- CLI sem login no host do remoto;
- pasta sem remoto;
- host de tipo desconhecido, ainda sem resposta (requisito "Tipo de um host desconhecido");
- issues desativadas no repositório;
- falha de rede ou de API, com a primeira linha do erro.

#### Scenario: gh sem login
- **WHEN** o repositório é do GitHub e o `gh` está instalado, mas sem login no `github.com`
- **THEN** a sub-aba mostra "gh sem login" e a sugestão `gh auth login`, e as sub-abas Changes, Detalhe, Docs e Deps funcionam normalmente

#### Scenario: Remoto fora do GitHub
- **WHEN** o único remoto aponta para um GitLab, e o `glab` está instalado e logado nele
- **THEN** a sub-aba lista as issues desse GitLab pelo `glab`, em vez de dizer que só o `github.com` é suportado

#### Scenario: glab não instalado
- **WHEN** o repositório é do `gitlab.com` e o `glab` não está no PATH
- **THEN** a sub-aba diz que o `glab` não foi encontrado e sugere instalá-lo

#### Scenario: tea sem login no host
- **WHEN** a pessoa escolheu Gitea para `git.empresa.com` e o `tea` não tem login nesse host
- **THEN** a sub-aba mostra "tea sem login em git.empresa.com" e a sugestão `tea login add --url https://git.empresa.com`

#### Scenario: gh não instalado
- **WHEN** o repositório é do GitHub e o `gh` não está no PATH
- **THEN** a sub-aba diz que o `gh` não foi encontrado e sugere instalá-lo

#### Scenario: Falha de rede
- **WHEN** a consulta ao provedor falha por rede
- **THEN** a sub-aba mostra a primeira linha do erro e `r tentar de novo`, e a lista anterior, se havia, continua à mostra

#### Scenario: Issues desativadas
- **WHEN** o repositório tem as issues desativadas nas configurações
- **THEN** a sub-aba diz que o repositório não usa issues

### Requirement: Limite do GitHub no lote
Quando a criação de um rótulo ou de uma issue do lote esbarrar no limite do provedor, o lote SHALL esperar 60 segundos e refazer o mesmo problema (rótulos e issue), até 3 repetições por problema. Limite é: o CLI não responder no prazo do painel, ou sair com um erro que fala em `timeout`, `timed out`, `rate limit`, `submitted too quickly`, `Retry later`, `HTTP 429` ou `429 Too Many Requests`. Os outros erros seguem "Parada no primeiro erro", também numa repetição.

#### Scenario: Limite e depois sucesso
- **WHEN** num lote de 8 a terceira issue falha com `HTTP 403: You have exceeded a secondary rate limit`, e a repetição cria a issue
- **THEN** nenhum `gh issue create` roda nos 60 segundos seguintes, saem as 8 issues, e o painel diz `8 issues criadas`

#### Scenario: Tempo esgotado sem a issue
- **WHEN** o `gh issue create` da terceira não responde no prazo, e a issue não aparece nem na busca do título nem na releitura das ligações
- **THEN** o lote espera 60 segundos e cria a terceira de novo

#### Scenario: Rótulo limitado
- **WHEN** a criação do rótulo `Média` falha com `HTTP 429: Too Many Requests`, e a repetição cria o rótulo
- **THEN** o lote espera 60 segundos, confere e cria o rótulo, cria a issue média, e segue

#### Scenario: Erro comum numa repetição
- **WHEN** a terceira esbarra no limite, e a repetição falha com `HTTP 422: Validation Failed`
- **THEN** o painel diz `parou em 3 de 8: gh: HTTP 422: Validation Failed`, e a terceira não é tentada de novo

#### Scenario: Erro de rede não é limite
- **WHEN** a terceira falha com `connection reset by peer`
- **THEN** o painel diz `parou em 3 de 8: gh: connection reset by peer`, sem esperar nem repetir

#### Scenario: Limite do GitLab
- **WHEN** num lote no GitLab o `glab` falha com `429 Too Many Requests` na quinta issue
- **THEN** nenhum `glab issue create` roda nos 60 segundos seguintes, e a quinta é tentada de novo
