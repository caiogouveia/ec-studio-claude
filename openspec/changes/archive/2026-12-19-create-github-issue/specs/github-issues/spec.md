# Spec Delta

## MODIFIED Requirements

### Requirement: Teclas da sub-aba Issues
Em CODE, na sub-aba Issues, SHALL valer:
- `n` nova change;
- `o` abrir;
- `c` comentar e publicar;
- `x` fechar (só em issue de change arquivada);
- `f` filtro por título ou número;
- `l` ir à change ativa vinculada (no Detalhe);
- `a` nova issue (o segundo `a` publica).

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

## ADDED Requirements

### Requirement: Campo da nova issue
A ação `nova issue` (`a`, ou o botão `nova issue` no topo da lista) SHALL abrir um campo de várias linhas em INSERT: a primeira linha não vazia é o título, e o resto, sem as linhas em branco do começo, é o corpo. Enter MUST NOT publicar: volta ao CODE com o texto guardado e arma `publicar issue "<título>" em <repo>? a de novo`, com o título cortado em 40 caracteres. Outra tecla desarma sem perder o texto.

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
