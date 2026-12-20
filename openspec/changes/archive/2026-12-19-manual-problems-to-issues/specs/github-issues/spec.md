## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Teclas da lista de problemas do manual
Na lista de problemas do manual, em CODE, SHALL valer: `j`/`k` andam, `a` abre e publica a issue do problema, `o` abre a página do módulo, `f` filtra, `r` relê o manual e as issues ligadas, e `m` ou `h` voltam às issues. O rodapé e a ajuda MUST listar essas teclas.

#### Scenario: Rodapé da lista
- **WHEN** a pessoa está na lista de problemas
- **THEN** o rodapé mostra `a`, `o`, `f` e `m`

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
O `a` seguinte ao Enter SHALL criar a issue no repositório da sub-aba Issues, uma vez só, com o título e o corpo do campo, o rótulo `manual-tecnico` e, no fim do corpo, uma marca oculta (comentário HTML) com a identidade do problema. A marca MUST ser acrescentada na publicação e não aparece no campo. Antes de criar, o painel MUST conferir de novo as issues ligadas: se o problema já tiver issue, não cria, e avisa `já tem #<n>`. Depois de criar, o campo é esvaziado, o painel avisa `issue #<n> criada`, e o problema passa a mostrar `#<n>`. A falha ambígua segue a regra de hoje: se a issue foi criada, o problema é ligado a ela do mesmo jeito.

#### Scenario: Issue criada com o rótulo
- **WHEN** a pessoa confirma com `a` a issue do crítico do módulo 03
- **THEN** o GitHub recebe uma issue com o rótulo `manual-tecnico` e a marca do problema no corpo, o painel avisa `issue #41 criada`, e o problema mostra `#41`

#### Scenario: Outra pessoa criou a issue antes
- **WHEN** entre abrir o campo e confirmar, a issue #43 com a marca do problema é criada por outra pessoa
- **THEN** nenhuma issue é criada, o painel avisa `já tem #43`, e o texto continua no campo

#### Scenario: Releitura falha depois de criar
- **WHEN** a issue #41 é criada e a releitura das issues ligadas falha
- **THEN** o painel avisa `issue #41 criada`, o problema mostra `#41`, e a lista mostra o aviso da falha da leitura

### Requirement: Rótulo manual-tecnico
Antes de criar a issue de um problema, o painel SHALL conferir se o repositório tem o rótulo `manual-tecnico`, sem distinguir maiúsculas. Se não tiver, cria o rótulo, sem mudar nenhum rótulo existente. Se a criação do rótulo falhar e ele continuar ausente, nenhuma issue é criada, o painel mostra a primeira linha do erro e o texto continua no campo. Se uma criação de issue falhar, a próxima publicação confere o rótulo de novo.

#### Scenario: Rótulo inexistente
- **WHEN** o repositório não tem o rótulo `manual-tecnico` e a pessoa publica a issue de um problema
- **THEN** o rótulo é criado, e a issue é criada com ele

#### Scenario: Rótulo com outra caixa
- **WHEN** o repositório tem o rótulo `Manual-Tecnico`
- **THEN** nenhum rótulo é criado nem alterado, e a issue é criada

#### Scenario: Falha ao criar o rótulo
- **WHEN** a criação do rótulo falha com `HTTP 403: Resource not accessible`
- **THEN** nenhuma issue é criada, o painel mostra `HTTP 403: Resource not accessible`, e o texto continua no campo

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
