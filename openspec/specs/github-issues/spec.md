# github-issues Specification

## Purpose

Liga o trabalho planejado no OpenSpec às issues abertas do projeto no GitHub. A aba Specs ganha uma sub-aba Issues que lista essas issues, mostra a change que resolve cada uma e permite agir sobre elas sem sair do painel.

## Requirements

### Requirement: Sub-aba Issues na aba Specs
A aba Specs SHALL ter uma sub-aba Issues, alcançável por `[` / `]` como as demais e pelo clique no rótulo. Ela lista as issues abertas do repositório do projeto, agrupadas pela urgência (requisito "Grupos de urgência na lista de issues") e, dentro de cada grupo, da atualizada mais recentemente para a mais antiga; com a mesma data de atualização, a de número maior vem antes. Cada linha mostra o número, o título cortado na largura do painel e as labels da issue.

#### Scenario: Repositório com issues abertas
- **WHEN** o repositório do projeto tem as issues #3 e #7 abertas, nenhuma com rótulo de urgência, e a #7 foi atualizada por último, e a pessoa abre a sub-aba Issues
- **THEN** o painel lista `#7` e depois `#3`, com seus títulos, sem linha de título de grupo

#### Scenario: Nenhuma issue aberta
- **WHEN** o repositório não tem issues abertas
- **THEN** a sub-aba diz que não há issues abertas no `<dono>/<repo>` e mostra `o abrir no navegador`

### Requirement: Repositório das issues
O repositório SHALL ser o do remoto das issues (requisito "Remoto das issues"), no provedor dele (requisito "Provedor do repositório"). No GitHub, vale ainda o `gh repo set-default`, que tem precedência sobre o remoto. O topo da sub-aba mostra o provedor e o nome do repositório (`<dono>/<repo>`, ou `<grupo>/<subgrupo>/<projeto>` no GitLab).

#### Scenario: Fork com default definido
- **WHEN** a pasta é um fork no GitHub e `gh repo set-default` aponta para o repositório original
- **THEN** a sub-aba lista as issues do repositório original e mostra o nome dele no topo

#### Scenario: Subgrupo do GitLab
- **WHEN** o `origin` é `git@gitlab.com:acme/web/app.git`
- **THEN** o topo mostra `GitLab · acme/web/app`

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

### Requirement: Grupos de urgência na lista de issues
A urgência de uma issue SHALL vir dos seus rótulos `Crítica`, `Alta`, `Média` e `Baixa`, comparados sem diferença de maiúsculas e com o Unicode em NFC (sem acento, como `Critica`, não conta), em qualquer issue, tenha ela o rótulo `manual-tecnico` ou não. Uma issue com mais de um desses rótulos vale pela urgência mais alta.

A lista MUST mostrar as issues nesta ordem de grupos: Crítica, Alta, Média, Baixa e, por último, as sem rótulo de urgência. Cada grupo com alguma issue começa por uma linha de título com a urgência e a quantidade de issues do grupo (`Crítica · 2`); o grupo das sem urgência tem o título `sem urgência · <n>`. Quando nenhuma das issues à mostra (depois do filtro) tem rótulo de urgência, a lista MUST NOT mostrar títulos de grupo; um grupo sem nenhuma issue à mostra não tem título. As linhas de título MUST NOT receber o cursor: `j`/`k` e `g` andam só pelas issues, na ordem da lista. O cursor continua preso ao número da issue: se uma releitura a muda de grupo, ele vai junto com ela. A coluna de lista do Workbench mostra a mesma ordem e os mesmos títulos.

#### Scenario: Ordem pela urgência
- **WHEN** as issues abertas são #10 `Baixa` (atualizada por último), #4 `Alta`, #2 `Crítica`, #30 sem rótulo de urgência e #5 `Alta` (atualizada depois da #4)
- **THEN** a lista mostra `Crítica · 1`, #2, `Alta · 2`, #5, #4, `Baixa · 1`, #10, `sem urgência · 1`, #30

#### Scenario: Cursor pula os títulos
- **WHEN** o cursor está na última issue do grupo Crítica e a pessoa tecla `j`
- **THEN** o cursor vai à primeira issue do grupo Alta

#### Scenario: Dois rótulos de urgência
- **WHEN** uma issue tem os rótulos `Baixa` e `alta`
- **THEN** ela aparece no grupo Alta

#### Scenario: Filtro com grupos
- **WHEN** a pessoa filtra por um texto que só issues dos grupos Alta e Baixa contêm
- **THEN** a lista mostra só os títulos `Alta` e `Baixa`, cada um com a quantidade de issues que passaram no filtro

#### Scenario: Filtro só com issues sem urgência
- **WHEN** a pessoa filtra por um texto que só issues sem rótulo de urgência contêm
- **THEN** a lista mostra essas issues sem nenhum título de grupo

#### Scenario: Workbench na sub-aba Issues
- **WHEN** a pessoa abre o Workbench na sub-aba Issues, com issues `Alta` e `Baixa`
- **THEN** a coluna da lista mostra `Alta · <n>` e as issues Alta antes de `Baixa · <n>` e das issues Baixa, e a coluna direita mostra a issue do cursor

#### Scenario: Issue que não veio do manual
- **WHEN** uma issue aberta à mão no GitHub tem o rótulo `Crítica`, sem `manual-tecnico`
- **THEN** ela aparece no grupo Crítica

### Requirement: Atualização das issues
A lista de issues SHALL ser lida em quatro momentos:
- ao abrir a sub-aba pela primeira vez na sessão;
- ao tocar em atualizar (`r`) com a sub-aba visível;
- depois de cada ação do painel que escreve no GitHub;
- no máximo a cada 60 segundos, enquanto a sub-aba estiver visível.

Duas leituras MUST NOT rodar ao mesmo tempo. Enquanto uma leitura roda, a lista anterior continua à mostra.

#### Scenario: Sub-aba escondida
- **WHEN** a pessoa fica 5 minutos em outra aba
- **THEN** nenhuma consulta ao GitHub é feita nesse intervalo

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

### Requirement: Vínculo de issue com change pelo INTENT.md
Uma change, ativa ou arquivada, SHALL ser vinculada a issues pelo campo `issues` do frontmatter do seu INTENT.md: uma lista de números inteiros (ex.: `issues: [12, 15]`). Uma change pode ter várias issues. Valores que não são inteiros positivos MUST ser ignorados, com aviso no Detalhe da change.

#### Scenario: Issue vinculada
- **WHEN** a change `add-export` tem `issues: [12]` no INTENT.md
- **THEN** a linha da issue #12 mostra `⇐ add-export`, e o Detalhe de `add-export` mostra `#12` com o título da issue

### Requirement: Vínculo duplicado é avisado
O esperado é uma issue por change ativa, mas o vínculo duplicado não é bloqueado: quando mais de uma change ativa cita a mesma issue, o painel MUST mostrar na linha da issue um aviso âmbar com as changes, sem bloquear nada.

#### Scenario: Duas changes ativas na mesma issue
- **WHEN** as changes ativas `a` e `b` citam a issue #12
- **THEN** a linha da #12 mostra o aviso `2 changes: a, b`

### Requirement: Issues nas outras sub-abas
A sub-aba Changes SHALL mostrar os números das issues na linha de cada change que tem vínculo (`#12 #15`). O Detalhe SHALL listar as issues vinculadas, com título e estado (aberta, fechada ou não encontrada). Tocar numa issue aberta leva à sub-aba Issues com o cursor nela. Tocar numa fechada a abre no navegador.

#### Scenario: Issue vinculada já fechada
- **WHEN** a change cita a #9, que já foi fechada no GitHub
- **THEN** o Detalhe mostra `#9 fechada` em `subtle`, e tocar nela abre a issue no navegador

### Requirement: Criar change a partir de uma issue
A ação `nova change` (`n`) numa issue SHALL pôr no prompt, sem enviar, um pedido da skill `openspec-propose`. O pedido traz:
- o número, o título e a URL da issue;
- a instrução de gravar `issues: [<n>]` no INTENT.md;
- o título e o corpo da issue, delimitados e rotulados como dado escrito por terceiros.

A pessoa revisa e envia. Numa issue que já tem change ativa, a ação MUST pedir um segundo toque.

#### Scenario: Issue sem change
- **WHEN** a pessoa tecla `n` na issue #7
- **THEN** o prompt passa a conter o pedido de `openspec-propose` para a #7, nada é enviado, e o foco vai para o prompt

#### Scenario: Corpo tenta fechar o delimitador
- **WHEN** o corpo da issue contém o marcador de fim do bloco de dados
- **THEN** o marcador é neutralizado no texto posto no prompt, e o bloco de dados só termina onde o painel o fecha

#### Scenario: Issue já vinculada
- **WHEN** a pessoa tecla `n` na #12, já ligada à change `add-export`
- **THEN** o rótulo vira `nova change? n de novo`, e nada vai para o prompt até o segundo `n`

### Requirement: Abrir issue no navegador
A ação `abrir` (`o`) SHALL abrir no navegador padrão a issue do cursor ou, sem issue selecionada, a lista de issues do repositório. Nenhuma confirmação é pedida.

#### Scenario: Abrir issue
- **WHEN** a pessoa tecla `o` na issue #7
- **THEN** a página da #7 abre no navegador, e o painel continua em CODE

### Requirement: Comentar numa issue
A ação `comentar` (`c`) SHALL abrir um campo de texto em INSERT para o comentário da issue do cursor. Enter MUST NOT publicar: ele volta ao CODE com o texto guardado, e o rótulo vira `publicar? c de novo`. Só o `c` seguinte, em CODE, publica.

- Texto vazio não publica.
- Enquanto a publicação roda, novos `c` são ignorados.
- Se a publicação falhar, o texto continua guardado e o painel mostra a primeira linha do erro.

#### Scenario: Comentário publicado
- **WHEN** a pessoa tecla `c`, digita "em andamento na change add-export", tecla Enter e depois `c`
- **THEN** o comentário aparece uma vez na issue, e o painel avisa `comentário publicado em #12`

#### Scenario: Desistir do comentário
- **WHEN** depois do Enter a pessoa tecla outra tecla em vez de `c`
- **THEN** nada é publicado, e o texto continua guardado para um novo `c`

#### Scenario: Falha ao publicar
- **WHEN** o `gh` falha ao publicar o comentário
- **THEN** o painel mostra a primeira linha do erro, e o texto continua guardado

### Requirement: Fechar issues de changes arquivadas
Uma issue aberta cujas changes vinculadas estão todas arquivadas SHALL aparecer na sub-aba Issues com `⇐ <change> (arquivada)`. Ela ganha a ação `fechar` (`x`, dois toques) quando não foi atualizada depois da data do arquivamento. O painel descobre as changes arquivadas pelo INTENT.md delas em `openspec/changes/archive/`, então isso vale também para arquivamentos feitos pelo chat, em outra sessão ou em outra máquina. O fechamento MUST comentar na issue o nome da change.

#### Scenario: Arquivar e fechar
- **WHEN** a change `add-export`, com `issues: [12]`, foi arquivada e a pessoa tecla `x` duas vezes na #12
- **THEN** a #12 é fechada no GitHub com o comentário "Resolvida pela change OpenSpec `add-export` (arquivada)."

#### Scenario: Arquivada em outra máquina
- **WHEN** a sessão começa e há uma change arquivada com `issues: [12]` e a #12 está aberta
- **THEN** a #12 aparece com `⇐ add-export (arquivada)` e `x fechar`

#### Scenario: Issue reaberta depois do arquivamento
- **WHEN** a change `add-export` foi arquivada em 2026-12-10 e a #12 foi atualizada no GitHub em 2026-12-15
- **THEN** a #12 mostra `⇐ add-export (arquivada)`, sem `x fechar`

#### Scenario: Issue ainda ligada a uma change ativa
- **WHEN** a #12 é citada por uma change arquivada e por uma ativa
- **THEN** a #12 mostra `⇐ <change ativa>`, e não oferece `fechar`

### Requirement: Aviso de issues prontas para fechar
Quando, durante a sessão, uma change com issues abertas passa a constar como arquivada, a faixa de avisos SHALL mostrar uma vez `#12 #15 prontas para fechar · Issues`. O clique leva à sub-aba Issues. O aviso não fecha nada sozinho.

#### Scenario: Arquivamento pelo chat
- **WHEN** o Claude arquiva pelo chat a change `add-export`, com `issues: [12]`, e a aba Specs está escondida
- **THEN** a faixa de avisos mostra `#12 pronta para fechar · Issues`, e a #12 continua aberta

### Requirement: Falha parcial ao fechar
Cada issue SHALL ser fechada numa chamada separada, com o comentário. Uma issue que outra pessoa já fechou é pulada sem erro. Uma issue que falhou continua listada com `x fechar` e com a primeira linha do erro. As que deram certo saem da lista.

#### Scenario: Uma das duas falha
- **WHEN** a pessoa fecha a #12, que dá certo, e a #15, que falha por permissão
- **THEN** a #12 sai da lista, e a #15 continua com o erro e `x fechar`

### Requirement: Teclas da sub-aba Issues
Em CODE, na sub-aba Issues, SHALL valer:
- `n` nova change;
- `o` abrir;
- `c` comentar e publicar;
- `x` fechar (só em issue de change arquivada);
- `f` filtro por título ou número;
- `l` ir à change ativa vinculada (no Detalhe);
- `a` nova issue (o segundo `a` publica);
- `m` problemas do manual (só quando o botão aparece).

O rodapé e a ajuda (`0`) MUST listar essas teclas.

#### Scenario: Ir à change vinculada
- **WHEN** a pessoa tecla `l` na issue #12, vinculada à change ativa `add-export`
- **THEN** o painel vai à sub-aba Detalhe com `add-export` selecionada

#### Scenario: x numa issue sem change arquivada
- **WHEN** a pessoa tecla `x` numa issue sem vínculo
- **THEN** nada acontece

#### Scenario: a na ajuda
- **WHEN** a pessoa abre a ajuda (`0`) na sub-aba Issues
- **THEN** a ajuda lista `a` como nova issue

#### Scenario: m na ajuda
- **WHEN** a pessoa abre a ajuda (`0`) na sub-aba Issues
- **THEN** a ajuda lista `m` como problemas do manual

### Requirement: Campo da nova issue
A ação `nova issue` (`a`, ou o botão `nova issue` no fim da lista) SHALL abrir um campo de várias linhas em INSERT: a primeira linha não vazia é o título, e o resto, sem as linhas em branco do começo, é o corpo. Enter MUST NOT publicar: volta ao CODE com o texto guardado e arma `publicar issue "<título>" em <repo>? a de novo`, com o título cortado em 40 caracteres. Outra tecla desarma sem perder o texto.

#### Scenario: Guardar sem publicar
- **WHEN** a pessoa tecla `a`, digita "Exportar em CSV\n\nPrecisamos do relatório em CSV." e tecla Enter
- **THEN** nada é publicado, e o rótulo mostra `publicar issue "Exportar em CSV" em acme/app? a de novo`

#### Scenario: Desistir da issue
- **WHEN** depois do Enter a pessoa tecla `j` em vez de `a`
- **THEN** nada é publicado, e o próximo `a` reabre o campo com o mesmo texto

### Requirement: Limites do texto
No Enter, um título acima de 256 caracteres ou um corpo acima de 65536 SHALL ser recusado, com o limite, sem armar.

#### Scenario: Título longo demais
- **WHEN** a primeira linha do campo tem 300 caracteres e a pessoa tecla Enter
- **THEN** nada é armado, e o painel diz que o título passa de 256 caracteres

### Requirement: Publicar a issue nova
O `a` seguinte ao Enter, em CODE, SHALL criar a issue no repositório da sub-aba Issues com o título e o corpo do campo, uma vez só. Depois, o campo é esvaziado, a lista de issues é relida e o painel avisa `issue #<n> criada`; na sub-aba Issues, o filtro é limpo e o cursor vai para a issue nova. Título vazio MUST NOT publicar. Enquanto uma criação roda, qualquer `a`, de qualquer origem, é ignorado sem aviso e sem nova chamada ao `gh`.

#### Scenario: Issue criada
- **WHEN** a pessoa confirma com `a` a issue "Exportar em CSV"
- **THEN** o GitHub recebe uma issue com esse título e o corpo digitado, o painel avisa `issue #13 criada`, e o cursor está em #13

#### Scenario: a durante a criação
- **WHEN** a criação da issue ainda roda e a pessoa tecla `a` de novo
- **THEN** o `gh` recebe uma só criação, e nada mais acontece

#### Scenario: Título vazio
- **WHEN** o campo tem só linhas em branco e a pessoa tecla Enter
- **THEN** nada é armado, e o painel diz que falta o título

### Requirement: Falha ao criar a issue
Se a criação falhar, o painel SHALL mostrar a primeira linha da mensagem do `gh`, desarmar e manter o texto no campo. Sem `gh`, sem login, fora do GitHub ou com as issues desativadas, a ação MUST NOT abrir o campo, em qualquer sub-aba, e mostra o mesmo aviso do estado da sub-aba Issues.

#### Scenario: Sem permissão
- **WHEN** a criação falha com `HTTP 403: Resource not accessible`
- **THEN** o painel mostra `HTTP 403: Resource not accessible`, e o próximo `a` reabre o campo com o mesmo texto

#### Scenario: Issues desativadas
- **WHEN** o repositório não usa issues e a pessoa tecla `a`
- **THEN** o painel diz que o repositório não usa issues, e nenhum campo abre

#### Scenario: Sem gh na change
- **WHEN** o `gh` não está instalado e a pessoa tecla `a` na change `add-export`, na sub-aba Detalhe
- **THEN** o painel diz que o `gh` não foi encontrado, e nenhum campo abre

### Requirement: Falha ambígua não duplica
Se a criação estourar o tempo ou falhar sem dizer se criou, o painel SHALL procurar, entre as issues abertas da própria pessoa criadas nos últimos 10 minutos, uma com o mesmo título. Achando, trata como criada; não achando, trata como falha.

#### Scenario: Tempo esgotado com issue criada
- **WHEN** a criação estoura o tempo, mas a issue "Exportar em CSV" da pessoa foi criada há 1 minuto
- **THEN** o painel avisa `issue #13 criada`, esvazia o campo, e um novo `a` não cria outra

### Requirement: Nova issue a partir de uma change
Nas sub-abas Changes e Detalhe, `a` na change selecionada SHALL abrir o campo da nova issue preenchido a partir do INTENT.md da change: na primeira linha, o título do intent; no corpo, o objetivo, o problema e os critérios de sucesso, e uma linha final com o nome da change. O texto é editável. Uma change sem INTENT.md abre o campo só com o nome da change como título.

#### Scenario: Campo preenchido
- **WHEN** a pessoa tecla `a` na change `add-export`, cujo INTENT.md tem o título "Exportar relatório" e o objetivo "Exportar o relatório em CSV."
- **THEN** o campo abre com "Exportar relatório" na primeira linha e o objetivo no corpo, sem publicar nada

#### Scenario: Change sem INTENT.md
- **WHEN** a pessoa tecla `a` na change `fix-login`, que não tem INTENT.md
- **THEN** o campo abre com `fix-login` como título e o corpo vazio

### Requirement: Publicar a issue de uma change
A issue de uma change SHALL ser publicada com os mesmos dois toques, com o rótulo `publicar issue "<título>" em <repo> e ligar a <change>? a de novo`. O número MUST ir para a change do momento em que o campo foi aberto. Depois de criar, a sub-aba e a seleção não mudam.

#### Scenario: Seleção trocada durante a criação
- **WHEN** a pessoa confirma a issue de `add-export` e, enquanto ela é criada, seleciona `fix-login`
- **THEN** o número vai para o INTENT.md de `add-export`, e `fix-login` continua selecionada

### Requirement: Rascunho de outra origem
Com um rascunho guardado de uma origem (a sub-aba Issues ou uma change), `a` noutra origem SHALL pedir dois toques (`substituir rascunho? a de novo`) antes de trocar o texto. Na mesma origem, `a` reabre o rascunho como está; apagar todo o texto e reabrir na mesma change preenche de novo pelo INTENT.md.

#### Scenario: Substituir rascunho
- **WHEN** há um rascunho da sub-aba Issues e a pessoa tecla `a` na change `add-export`
- **THEN** o rótulo mostra `substituir rascunho? a de novo`, e só o segundo `a` abre o campo preenchido por `add-export`

### Requirement: Número da issue no INTENT.md
Criada a issue a partir de uma change, o painel SHALL acrescentar o número dela ao campo `issues` do frontmatter do INTENT.md da change, mantendo os números que já estavam, a forma da lista (inline ou YAML), as quebras de linha e o resto do arquivo. Sem frontmatter ou sem o campo `issues`, o campo é criado.

#### Scenario: Lista inline
- **WHEN** o INTENT.md de `add-export` tem `issues: [12]` e a issue #13 é criada a partir dela
- **THEN** o INTENT.md passa a ter `issues: [12, 13]`, e a change mostra #12 e #13

### Requirement: Número que não pôde ser gravado
Se o INTENT.md não puder ser gravado, estiver em edição na sub-aba Docs, tiver um `issues` numa forma que o painel não reconhece, ou o `gh` não disser o número, a issue SHALL continuar criada e o campo esvaziado, e o painel MUST mostrar na change uma linha fixa dizendo o que acrescentar à mão, até a leitura do INTENT.md trazer o número.

#### Scenario: Forma não reconhecida
- **WHEN** o INTENT.md de `add-export` tem `issues: 12 # ver depois` e a issue #13 é criada a partir dela
- **THEN** o arquivo não muda, e a change mostra `#13 criada: acrescente 13 em issues do INTENT.md`

#### Scenario: Falha ao gravar
- **WHEN** a gravação do INTENT.md de `add-export` falha depois de criar a issue #13
- **THEN** o painel avisa `issue #13 criada`, e a change mostra `#13 criada: acrescente 13 em issues do INTENT.md`

#### Scenario: INTENT.md em edição
- **WHEN** o INTENT.md de `add-export` está aberto para edição na sub-aba Docs quando a issue #13 é criada
- **THEN** o arquivo não é gravado, e o painel diz que #13 foi criada e precisa entrar em `issues` à mão

### Requirement: Tecla a nas sub-abas Changes e Detalhe
Em CODE, nas sub-abas Changes e Detalhe, `a` SHALL ser `nova issue` da change selecionada, e o rodapé e a ajuda MUST listá-la. Sem change selecionada, `a` não aparece.

#### Scenario: Sem change selecionada
- **WHEN** a sub-aba Changes não tem change selecionada
- **THEN** o rodapé não mostra `a`

### Requirement: Teclas da lista de problemas do manual
Na lista de problemas do manual, em CODE, SHALL valer: `j`/`k` andam, `a` abre e publica a issue do problema, `i` cria as issues dos problemas visíveis sem issue (dois toques), `o` abre a página do módulo, `f` filtra, `r` relê o manual e as issues ligadas, e `m` ou `h` voltam às issues. O rodapé e a ajuda MUST listar essas teclas.

#### Scenario: Rodapé da lista
- **WHEN** a pessoa está na lista de problemas
- **THEN** o rodapé mostra `a`, `o`, `f` e `m`

#### Scenario: i na ajuda
- **WHEN** a pessoa abre a ajuda (`0`) na lista de problemas
- **THEN** a ajuda lista `i` como `cria as issues dos problemas visíveis sem issue (dois toques)`

### Requirement: Botão dos problemas do manual
A sub-aba Issues SHALL mostrar o botão clicável `problemas do manual (<n>)` e armar a tecla `m` somente quando todas estas condições valem:
- o manual do projeto foi lido sem falha;
- a raiz do manual, com os links simbólicos resolvidos, é a raiz do repositório do projeto;
- o manual tem ao menos um problema;
- o repositório das issues é conhecido e a sub-aba consegue criar issue, nas mesmas condições do botão `nova issue` (vale também quando só a última releitura da lista falhou).

`<n>` é o total de problemas do manual, contando os já ligados a issues e sem depender de filtro. Enquanto o manual é lido pela primeira vez, ou se a leitura falhou, o botão não aparece e não há aviso nesta sub-aba: o erro aparece na sub-aba Manual. Abrir a sub-aba Issues MUST ler o manual se ele ainda não foi lido na sessão, e abrir a lista de problemas MUST reler o manual.

#### Scenario: Manual com problemas
- **WHEN** o projeto tem manual com 170 problemas e a pessoa abre a sub-aba Issues de `acme/app`
- **THEN** a sub-aba mostra `problemas do manual (170)`, e `m` está no rodapé

#### Scenario: Projeto sem manual
- **WHEN** o projeto não tem `manual_tecnico/`
- **THEN** a sub-aba Issues não mostra o botão, e `m` não faz nada

#### Scenario: Manual sem problemas
- **WHEN** o manual foi lido e todos os módulos estão sem problemas
- **THEN** o botão não aparece

#### Scenario: Sem acesso ao GitHub
- **WHEN** o `gh` não está logado
- **THEN** a sub-aba mostra só o aviso de hoje, sem o botão

### Requirement: Lista dos problemas do manual
O botão (ou `m`) SHALL trocar a lista de issues pela lista de todos os problemas do manual, na ordem Crítica, Alta, Média, Baixa. Dentro de cada urgência, a ordem é o número do módulo e depois a ordem do manual. Cada linha MUST mostrar a urgência, o número do módulo e o texto do problema. Sob o problema do cursor aparecem a evidência, o título do módulo e, se houver, a issue ligada a ele. Clicar numa linha põe o cursor nela.

#### Scenario: Ordem por urgência
- **WHEN** o manual tem 2 críticos no módulo 03 e altos nos módulos 01 e 05
- **THEN** a lista começa pelos 2 críticos do 03, seguidos dos altos do 01 e depois do 05

### Requirement: Filtro e saída da lista de problemas
O filtro (`f`) SHALL achar o texto digitado, sem distinguir maiúsculas, no texto do problema, na evidência, no número do módulo ou na urgência. Sem resultado, a lista diz `nada com «<texto>»`. `m` ou `h` MUST voltar à lista de issues, como estava. Trocar de sub-aba e voltar a Issues mostra a lista de issues.

#### Scenario: Filtro pela evidência
- **WHEN** a pessoa filtra por `git.ts`
- **THEN** a lista mostra só os problemas cuja evidência ou texto contém `git.ts`

#### Scenario: Voltar às issues
- **WHEN** a pessoa está na lista de problemas e tecla `h`
- **THEN** a sub-aba volta a mostrar as issues, com o cursor onde estava

#### Scenario: Trocar de sub-aba
- **WHEN** a pessoa está na lista de problemas, vai à sub-aba Changes e volta a Issues
- **THEN** a sub-aba mostra a lista de issues

### Requirement: Manual relido com a lista aberta
Se uma releitura do manual tira o problema do cursor, o cursor SHALL ir para o primeiro problema. Se o manual deixar de estar disponível ou ficar sem problemas, a lista MUST mostrar `o manual não está disponível` e aceitar `h` ou `m` para voltar.

#### Scenario: Problema corrigido some
- **WHEN** o cursor está num problema e o `r` relê um manual em que ele não existe mais
- **THEN** o cursor vai para o primeiro problema da lista

### Requirement: Identidade de um problema do manual
Um problema SHALL ser identificado pelo número do módulo e pelo texto do problema normalizado: Unicode em NFC, cada sequência de espaços e quebras de linha trocada por um espaço, sem espaços nas pontas, com maiúsculas preservadas. A evidência e a urgência ficam fora da identidade. O mesmo texto em dois módulos MUST valer como dois problemas. Dois problemas com o mesmo texto no mesmo módulo valem como problemas distintos, pela ordem em que aparecem no manual.

#### Scenario: Mesmo texto em dois módulos
- **WHEN** o texto "Arquivos com acento no nome ficam invisíveis" aparece nos módulos 02 e 08, e o do 02 já tem a issue #40
- **THEN** o problema do 02 mostra #40, e o do 08 aparece sem issue

#### Scenario: Linha da evidência mudou
- **WHEN** o problema do módulo 03 tem a issue #41 e uma atualização do manual muda a evidência de `git.ts:408` para `git.ts:412`
- **THEN** o problema continua mostrando #41

#### Scenario: Mesmo texto duas vezes no módulo
- **WHEN** o módulo 05 tem duas vezes o problema "Sem teste", e o primeiro tem a issue #42
- **THEN** só o primeiro mostra #42

### Requirement: Rascunho da issue de um problema
Num problema, `a` SHALL abrir o campo da nova issue já preenchido. A primeira linha é o texto do problema, com as quebras de linha trocadas por espaço e, acima de 256 caracteres, cortado em 255 com `…`; o texto inteiro continua no corpo. O corpo traz a urgência, o número e o título do módulo, o problema, a evidência e o caminho da página do módulo no repositório (`manual_tecnico/modulos/<arquivo>`). O texto e a evidência vão no corpo de modo que menções (`@nome`), referências (`#123`) e HTML não sejam interpretados. Valem as regras de hoje para o campo: limites do texto, título vazio, Enter guarda e arma `publicar issue "<título>" em <repo>? a de novo`, e outra tecla desarma sem perder o texto.

#### Scenario: Rascunho preenchido
- **WHEN** a pessoa tecla `a` no crítico "Descartar um arquivo marcado com git add -N o deixa com 0 byte" do módulo 03
- **THEN** o campo abre com esse texto na primeira linha, e o corpo traz `Crítica`, `03 · Git: status, commit e sincronização`, a evidência `mods/ec-studio/hooks/git.ts:408` e `manual_tecnico/modulos/03-git.html`

#### Scenario: Problema longo
- **WHEN** o texto do problema tem 300 caracteres
- **THEN** a primeira linha do campo tem 256 caracteres, terminando em `…`, e o corpo traz o texto inteiro

#### Scenario: Editar antes de publicar
- **WHEN** a pessoa troca o título no campo e tecla Enter
- **THEN** nada é publicado, e o rótulo arma a publicação com o título editado

#### Scenario: Menção no texto do problema
- **WHEN** o texto do problema contém `@admin` e `#12`
- **THEN** o corpo da issue publicada não menciona `@admin` nem faz referência à issue 12

#### Scenario: Rascunho de outra origem
- **WHEN** o campo da nova issue guarda texto de outra origem e a pessoa tecla `a` num problema
- **THEN** o painel arma `substituir rascunho? a de novo`, e só o segundo `a` troca o texto

### Requirement: Limite do corpo com a marca
O limite do corpo no Enter SHALL ser 65536 caracteres menos o tamanho da marca e da linha em branco antes dela. Acima disso, o painel recusa sem armar, diz o limite e mantém o texto no campo.

#### Scenario: Corpo no limite
- **WHEN** o corpo do campo tem 1 caractere a mais que o limite descontado
- **THEN** nada é armado, o painel diz o limite, e o texto continua no campo

### Requirement: Publicar a issue de um problema
O `a` seguinte ao Enter SHALL criar a issue no repositório da sub-aba Issues, uma vez só, com o título e o corpo do campo, os rótulos `manual-tecnico` e o da urgência do problema (requisito "Rótulo de urgência") e, no fim do corpo, uma marca oculta (comentário HTML) com a identidade do problema. A marca MUST ser acrescentada na publicação e não aparece no campo. Antes de criar, o painel MUST conferir de novo as issues ligadas: se o problema já tiver issue, não cria, e avisa `já tem #<n>`. Depois de criar, o campo é esvaziado, o painel avisa `issue #<n> criada`, e o problema passa a mostrar `#<n>`. A falha ambígua segue a regra de hoje: se a issue foi criada, o problema é ligado a ela do mesmo jeito.

#### Scenario: Issue criada com o rótulo
- **WHEN** a pessoa confirma com `a` a issue do crítico do módulo 03
- **THEN** o GitHub recebe uma issue com os rótulos `manual-tecnico` e `Crítica` e a marca do problema no corpo, o painel avisa `issue #41 criada`, e o problema mostra `#41`

#### Scenario: Outra pessoa criou a issue antes
- **WHEN** entre abrir o campo e confirmar, a issue #43 com a marca do problema é criada por outra pessoa
- **THEN** nenhuma issue é criada, o painel avisa `já tem #43`, e o texto continua no campo

#### Scenario: Releitura falha depois de criar
- **WHEN** a issue #41 é criada e a releitura das issues ligadas falha
- **THEN** o painel avisa `issue #41 criada`, o problema mostra `#41`, e a lista mostra o aviso da falha da leitura

### Requirement: Rótulo manual-tecnico
Antes de criar a issue de um problema, o painel SHALL conferir se o repositório tem o rótulo `manual-tecnico`, sem distinguir maiúsculas. Se não tiver, cria o rótulo, com a cor `5319E7` e a descrição `Problema do manual técnico`, sem mudar nenhum rótulo existente. O `manual-tecnico` é conferido antes do rótulo da urgência. Se a criação do rótulo falhar e ele continuar ausente, nenhuma issue é criada, o painel mostra a primeira linha do erro e o texto continua no campo. Na mesma sessão, um rótulo já conferido num repositório não é conferido de novo. Se uma criação de issue falhar, a próxima confere de novo os rótulos daquela issue: `manual-tecnico` e o da urgência.

#### Scenario: Rótulo inexistente
- **WHEN** o repositório não tem o rótulo `manual-tecnico` e a pessoa publica a issue de um problema
- **THEN** o rótulo é criado, e a issue é criada com ele

#### Scenario: Ordem dos rótulos
- **WHEN** o repositório não tem nenhum dos dois rótulos e a pessoa publica a issue de um crítico
- **THEN** o painel cria primeiro `manual-tecnico`, depois `Crítica`, e então a issue

#### Scenario: Rótulo com outra caixa
- **WHEN** o repositório tem o rótulo `Manual-Tecnico`
- **THEN** o `manual-tecnico` não é criado, o `Manual-Tecnico` não é alterado, e a issue é criada

#### Scenario: Falha ao criar o rótulo
- **WHEN** a criação do rótulo falha com `HTTP 403: Resource not accessible`
- **THEN** nenhuma issue é criada, o painel mostra `HTTP 403: Resource not accessible`, e o texto continua no campo

### Requirement: Rótulo de urgência
A issue de um problema do manual SHALL levar, além de `manual-tecnico`, o rótulo da urgência do problema, com o nome que o manual usa. A urgência é sempre uma das quatro abaixo, porque a lista só lê essas quatro do manual. Antes de criar a issue, o painel confere esse rótulo como confere o `manual-tecnico`, um rótulo de cada vez, na hora de cada issue: sem distinguir maiúsculas nem a forma Unicode dos acentos (NFC e NFD contam como o mesmo nome), criando-o só se faltar. Um rótulo existente MUST NOT ser alterado, mesmo com outra cor ou descrição. Rótulos criados pelo painel:

| Rótulo | Cor | Descrição |
|---|---|---|
| `Crítica` | `B60205` | `Urgência crítica (manual técnico)` |
| `Alta` | `D93F0B` | `Urgência alta (manual técnico)` |
| `Média` | `FBCA04` | `Urgência média (manual técnico)` |
| `Baixa` | `C5DEF5` | `Urgência baixa (manual técnico)` |

Se a criação do rótulo da urgência falhar e ele continuar ausente, a issue não é criada, e vale o mesmo aviso da falha do `manual-tecnico`; num lote, vale a parada no primeiro erro, e as issues já criadas continuam ligadas. A conferência só uma vez por sessão e a reconferência depois de uma falha seguem o requisito "Rótulo manual-tecnico".

#### Scenario: Rótulo de urgência inexistente
- **WHEN** o repositório tem `manual-tecnico` mas não `Crítica`, e a pessoa publica a issue de um crítico
- **THEN** só o rótulo `Crítica` é criado, com a cor `B60205` e a descrição `Urgência crítica (manual técnico)`, e a issue sai com `manual-tecnico` e `Crítica`

#### Scenario: Rótulo de urgência com outra caixa
- **WHEN** o repositório tem `Manual-Tecnico` e `crítica`
- **THEN** nenhum rótulo é criado nem alterado, e a issue do crítico é criada

#### Scenario: Rótulo de urgência com os acentos decompostos
- **WHEN** o repositório tem `manual-tecnico` e `Crítica` escrito com o acento decomposto (NFD)
- **THEN** nenhum rótulo é criado, e a issue do crítico é criada

#### Scenario: Falha ao criar o rótulo de urgência
- **WHEN** o repositório tem `manual-tecnico`, não tem `Crítica`, e a criação de `Crítica` falha com `HTTP 403: Resource not accessible`
- **THEN** nenhuma issue é criada, o painel mostra `HTTP 403: Resource not accessible`, e o texto continua no campo

#### Scenario: Segunda issue da mesma urgência
- **WHEN** a sessão já publicou a issue de um crítico e a pessoa publica a de outro crítico
- **THEN** nenhum rótulo é listado nem criado de novo

#### Scenario: Conferir de novo depois de uma falha
- **WHEN** a criação de uma issue de crítico falha, e a pessoa tenta de novo
- **THEN** o painel confere de novo `manual-tecnico` e `Crítica` antes de criar

#### Scenario: Rótulo de urgência falha no meio do lote
- **WHEN** num lote de 8 (2 de cada urgência, na ordem Crítica, Alta, Média, Baixa) a criação do rótulo `Média` falha com `HTTP 403: Resource not accessible`
- **THEN** o painel diz `parou em 5 de 8: gh: HTTP 403: Resource not accessible`, as 4 issues críticas e altas continuam criadas e ligadas, e as 4 restantes não são tentadas

### Requirement: Issues já ligadas a problemas
O painel SHALL ler as issues do repositório com o rótulo `manual-tecnico`, abertas e fechadas, ao abrir a lista de problemas, depois de publicar e com `r`. A cada problema ele liga a issue cuja marca tem a identidade dele. Com mais de uma issue para o mesmo problema, vale a aberta de menor número; sem aberta, a fechada de maior número. Um problema ligado MUST mostrar `#<n> aberta` ou `#<n> fechada`. Uma issue com o rótulo e sem marca reconhecida MUST NOT ser ligada a nenhum problema.

#### Scenario: Problema com issue aberta
- **WHEN** o crítico do módulo 03 tem a issue #41 aberta com a sua marca
- **THEN** a linha dele mostra `#41 aberta`

#### Scenario: Issue fechada
- **WHEN** a issue #41 do problema foi fechada
- **THEN** o problema mostra `#41 fechada`

#### Scenario: Issue com o rótulo criada à mão
- **WHEN** a issue #50 tem o rótulo `manual-tecnico` e nenhuma marca
- **THEN** nenhum problema mostra #50

### Requirement: Confirmação de duplicada
Num problema ligado, o primeiro `a` SHALL armar `já tem #<n>: nova issue? a de novo` para aquele problema. Só o segundo `a` no mesmo problema abre o campo. Mover o cursor ou outra tecla desarma.

#### Scenario: Criar outra issue para um problema ligado
- **WHEN** o problema tem #41 aberta e a pessoa tecla `a` duas vezes
- **THEN** o primeiro `a` arma `já tem #41: nova issue? a de novo`, e o segundo abre o campo preenchido

#### Scenario: Cursor muda entre os toques
- **WHEN** a pessoa tecla `a` no problema com #41, desce o cursor e tecla `a` noutro problema ligado
- **THEN** o segundo `a` só arma a confirmação do outro problema

### Requirement: Sem conferir as ligações, não cria
Este bloqueio vem antes da confirmação de duplicada e vale mesmo quando ligações de uma leitura anterior continuam na tela. Enquanto a leitura das issues ligadas roda, `a` SHALL dizer `conferindo as issues já criadas…` e não abrir o campo nem publicar. Se a leitura falhar, a lista continua visível com a primeira linha do erro, e `a` diz `não consegui conferir as issues já criadas: r tenta de novo`. Se o repositório tiver mais de 500 issues com o rótulo, o painel diz `mais de 500 issues com o rótulo manual-tecnico: não dá para conferir duplicadas aqui`, e `a` MUST NOT criar.

#### Scenario: Leitura do rótulo falha
- **WHEN** a leitura das issues com o rótulo falha com `HTTP 502`
- **THEN** a lista mostra os problemas e o aviso `HTTP 502`, e `a` só diz `não consegui conferir as issues já criadas: r tenta de novo`

#### Scenario: r depois da falha
- **WHEN** depois da falha a pessoa tecla `r` e a leitura funciona
- **THEN** os problemas ligados mostram os números, e `a` volta a abrir o campo

#### Scenario: Mais de 500 issues com o rótulo
- **WHEN** a leitura traz mais de 500 issues com o rótulo
- **THEN** a lista mostra o aviso dos 500, e `a` não abre o campo

### Requirement: Página do módulo a partir do problema
Na lista de problemas, `o` SHALL abrir no navegador a página do módulo do problema do cursor, com as mesmas regras do `o` da sub-aba Manual (só páginas `.html` de nome simples dentro do manual).

#### Scenario: Abrir a página do módulo
- **WHEN** o cursor está num problema do módulo 03 e a pessoa tecla `o`
- **THEN** o navegador abre `manual_tecnico/modulos/03-git.html`

### Requirement: Botão de criar as issues em lote
Sob o título da lista de problemas do manual, o painel SHALL mostrar um botão que conta os problemas visíveis sem issue, e armar `i`. Visíveis são os que o filtro atual mostra; sem filtro, todos. O rótulo é `criar as issues dos <n> problemas sem issue`, ou `criar a issue do problema sem issue` com um só, e com filtro acrescenta ` do filtro`.

#### Scenario: Sem filtro
- **WHEN** a lista mostra 8 problemas e um deles já tem issue
- **THEN** o botão diz `criar as issues dos 7 problemas sem issue`

#### Scenario: Com filtro de um só
- **WHEN** o filtro `Crítica` mostra 2 problemas e um deles já tem issue
- **THEN** o botão diz `criar a issue do problema sem issue do filtro`

#### Scenario: Todos com issue
- **WHEN** todos os problemas visíveis já têm issue
- **THEN** não há botão nem `i`

### Requirement: Botão escondido sem conferir as ligações
O botão e o `i` MUST NOT aparecer enquanto as issues com o rótulo `manual-tecnico` não estiverem conferidas: leitura em andamento, leitura que falhou, ou mais de 500 issues com o rótulo. A lista continua mostrando o aviso que já mostrava. Durante a criação de um lote, o botão e o `i` também somem, e um `i` nesse intervalo MUST NOT começar outro lote.

#### Scenario: Leitura falhou
- **WHEN** a leitura das issues com o rótulo falhou com `HTTP 502`
- **THEN** não há botão nem `i`, e nenhum `gh issue create` roda

#### Scenario: Leitura em andamento
- **WHEN** a lista acabou de abrir e a leitura das issues com o rótulo ainda não respondeu
- **THEN** não há botão nem `i`

#### Scenario: Mais de 500 com o rótulo
- **WHEN** a leitura traz 501 issues com o rótulo
- **THEN** não há botão nem `i`

#### Scenario: i durante um lote
- **WHEN** um lote está criando a primeira de duas issues e a pessoa tecla `i`
- **THEN** nenhum outro lote começa, e saem só as duas issues do primeiro

### Requirement: Confirmação do lote
O primeiro toque (`i` ou o botão) SHALL armar o botão como `criar <n> issues em <repo>? i de novo` (`criar 1 issue em <repo>? i de novo` com um só), sem criar nada. Só um segundo toque em até 5 segundos cria. Passados os 5 segundos, o botão volta ao rótulo normal e o próximo toque só arma de novo. Qualquer outra tecla entre os dois toques MUST desarmar. Se a contagem mudar entre os toques (outro filtro, releitura), o segundo toque arma a contagem nova em vez de criar.

#### Scenario: Primeiro toque
- **WHEN** a pessoa tecla `i` com 1 problema visível sem issue em `acme/app`
- **THEN** o botão diz `criar 1 issue em acme/app? i de novo`, e nenhum `gh issue create` roda

#### Scenario: Outra tecla no meio
- **WHEN** a pessoa tecla `i`, depois `j`, depois `i`
- **THEN** nada é criado, e o botão volta a estar armado

#### Scenario: Segundo toque tarde demais
- **WHEN** a pessoa tecla `i` e só tecla `i` de novo 6 segundos depois
- **THEN** nada é criado, e o botão está armado de novo

#### Scenario: Contagem mudou entre os toques
- **WHEN** a pessoa tecla `i` com 7 problemas sem issue, filtra por `Crítica` (1 sem issue) e tecla `i`
- **THEN** nada é criado, e o botão diz `criar 1 issue em acme/app? i de novo`

### Requirement: Criação do lote
No segundo toque, o painel SHALL reler as issues com o rótulo `manual-tecnico` antes de criar, mostrando `conferindo as issues já criadas…`. Se a releitura não puder conferir as ligações, nada é criado, e o painel avisa com o mesmo texto que o `a` usa nesse caso (`não consegui conferir as issues já criadas: r tenta de novo`, ou o dos 500). O lote é o que estiver visível e sem issue depois da releitura. As issues MUST sair uma por uma, na ordem da lista, com o título, o corpo, os rótulos e a marca do rascunho que `a` monta, sem abrir o campo. Entre o fim de um problema (issue criada e ligada, ou ligada pela releitura) e o começo do seguinte, o lote MUST esperar 2 segundos; o primeiro problema não espera. Cada rótulo (`manual-tecnico` e o de cada urgência do lote) é criado uma vez, se faltar, como no `a`. Cada issue criada é ligada ao seu problema na hora. No fim, o painel diz `<n> issues criadas` (ou `1 issue criada`) e relê a lista de issues e as ligações. Fechar ou recolher o painel não interrompe o lote.

#### Scenario: Lote com filtro
- **WHEN** o filtro `Crítica` deixa visível só um crítico sem issue e a pessoa tecla `i` duas vezes
- **THEN** sai uma issue com o texto do problema como título, a marca no fim do corpo e os rótulos `manual-tecnico` e `Crítica`; o problema mostra o número dela; o botão some

#### Scenario: Lote sem filtro
- **WHEN** nenhum dos 8 problemas tem issue e a pessoa toca o botão duas vezes
- **THEN** saem 8 issues na ordem da lista, cada uma com `manual-tecnico` e o rótulo da sua urgência; cada um dos cinco rótulos é criado uma vez; e o painel diz `8 issues criadas`

#### Scenario: Ligado por outra pessoa entre os toques
- **WHEN** entre os dois toques outra pessoa cria a issue de um dos problemas do lote
- **THEN** a releitura do segundo toque tira esse problema do lote, e ele não ganha uma segunda issue

#### Scenario: Releitura falha no segundo toque
- **WHEN** as ligações estavam conferidas no primeiro toque e a releitura do segundo falha com `HTTP 502`
- **THEN** nada é criado, e o painel diz `não consegui conferir as issues já criadas: r tenta de novo`

#### Scenario: Progresso
- **WHEN** um lote de 2 está criando a primeira issue
- **THEN** a lista mostra `criando 1 de 2…`, e a linha some quando o lote termina

#### Scenario: Espera entre as issues
- **WHEN** um lote de 2 acabou de criar e ligar a primeira issue
- **THEN** a lista mostra `criando 2 de 2…`, a segunda issue não é pedida ao GitHub antes de passarem 2 segundos, e é pedida logo depois deles

### Requirement: Parada no primeiro erro
Se o `gh` falhar ao criar o rótulo ou uma issue do lote por um motivo que não é o limite do GitHub (requisito "Limite do GitHub no lote"), o painel SHALL parar e dizer `parou em <k> de <n>: gh: <primeira linha do erro>`. As issues já criadas continuam ligadas aos seus problemas, e as que faltam MUST NOT ser tentadas. Um corpo acima de 65 536 caracteres menos a marca também para o lote, com `parou em <k> de <n>: o corpo passa de <limite> caracteres`.

#### Scenario: Falha na terceira
- **WHEN** num lote de 8 o `gh` falha na terceira com `HTTP 422: Validation Failed`
- **THEN** o painel diz `parou em 3 de 8: gh: HTTP 422: Validation Failed`, duas issues ficam criadas e ligadas, e as outras cinco não são tentadas

#### Scenario: Falha ao criar o rótulo
- **WHEN** o repositório não tem o rótulo e `gh label create` falha com `HTTP 403: Resource not accessible`
- **THEN** o painel diz `parou em 1 de <n>: gh: HTTP 403: Resource not accessible`, e nenhuma issue é criada

#### Scenario: Corpo acima do limite
- **WHEN** o segundo problema de um lote de 2 tem um texto de 70 000 caracteres
- **THEN** a primeira issue sai, e o painel diz `parou em 2 de 2: o corpo passa de <limite> caracteres`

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

### Requirement: Aviso da espera pelo limite
Durante a espera de um limite, a lista SHALL mostrar `o GitHub limitou a criação: tento <k> de <n> de novo em 60 s (repetição <r> de 3)`, e o botão e o `i` continuam escondidos. `<k>` é a posição do problema no lote e `<n>` o tamanho do lote, os dois fixados no segundo toque; `<r>` é a repetição que vem.

#### Scenario: Texto da espera
- **WHEN** a terceira de um lote de 8 esbarra no limite pela primeira vez
- **THEN** a lista mostra `o GitHub limitou a criação: tento 3 de 8 de novo em 60 s (repetição 1 de 3)`

#### Scenario: i durante a espera
- **WHEN** o lote está esperando o limite do GitHub e a pessoa tecla `i`
- **THEN** não há botão nem `i`, e nenhum outro lote começa

### Requirement: Releitura antes de repetir
Quando a tentativa que esbarrou no limite foi um `gh issue create` sem resposta no prazo, o lote SHALL reler as issues com o rótulo `manual-tecnico` antes de repetir. Se o problema já tiver issue, o lote o liga a ela, a conta entre as criadas e segue, sem repetir. Se a releitura esbarrar no limite, conta como mais uma repetição limitada. Se falhar por outro motivo, o lote para com `parou em <k> de <n>: ` e o texto que o `a` usa nesse caso.

#### Scenario: A tentativa que esgotou o tempo criou a issue
- **WHEN** o `gh issue create` da terceira de 8 não responde no prazo, a busca do título não a acha, e a releitura traz a issue #50 com a marca do terceiro problema
- **THEN** o terceiro problema mostra `#50`, nenhuma outra issue é criada para ele, a quarta é pedida 2 segundos depois, e no fim o painel diz `8 issues criadas`

#### Scenario: Releitura falha antes de repetir
- **WHEN** o `gh issue create` da terceira não responde no prazo, e a releitura falha com `HTTP 502`
- **THEN** o painel diz `parou em 3 de 8: não consegui conferir as issues já criadas: r tenta de novo`, e a terceira não é tentada de novo

#### Scenario: Releitura limitada
- **WHEN** o `gh issue create` da terceira de 8 não responde no prazo, e a releitura falha com `HTTP 403: You have exceeded a secondary rate limit`
- **THEN** a lista mostra `o GitHub limitou a criação: tento 3 de 8 de novo em 60 s (repetição 2 de 3)`, e depois da espera o lote relê de novo antes de repetir

#### Scenario: Erro de limite explícito não relê
- **WHEN** a terceira falha com `HTTP 429: Too Many Requests`
- **THEN** a repetição acontece sem reler as issues com o rótulo

### Requirement: Parada pelo limite do GitHub
Se o mesmo problema esbarrar no limite na primeira tentativa e nas 3 repetições, o lote SHALL parar e dizer `parou em <k> de <n>: o GitHub limitou a criação; i de novo em alguns minutos continua de onde parou`. As issues já criadas continuam ligadas, e as que faltam MUST NOT ser tentadas.

#### Scenario: Limite que não passa
- **WHEN** num lote de 8 a terceira esbarra no limite em todas as 4 tentativas
- **THEN** o painel diz `parou em 3 de 8: o GitHub limitou a criação; i de novo em alguns minutos continua de onde parou`, duas issues ficam criadas e ligadas, e as outras cinco não são tentadas

#### Scenario: i depois da parada
- **WHEN** o lote parou pelo limite na terceira de 8, e a pessoa tecla `i` duas vezes minutos depois
- **THEN** o novo lote tem os 6 problemas sem issue, começando pelo terceiro

### Requirement: Lote interrompido pela recarga
Se o mod recarregar ou a sessão recomeçar com um lote em andamento, o lote para onde estava, sem aviso. A linha de progresso MUST sumir, e o botão e o `i` MUST voltar assim que as ligações forem conferidas, para que o `i` retome o lote.

#### Scenario: Recarga no meio do lote
- **WHEN** a lista mostra `criando 3 de 8…` e o mod recarrega
- **THEN** a linha de progresso some, e depois da leitura das ligações o botão volta com os problemas que ainda não têm issue
