## ADDED Requirements

### Requirement: Caminho de arquivo literal
Toda ação do painel que roda o git sobre um arquivo escolhido (stage, unstage, descartar, apagar um arquivo novo, resolver conflito com `nosso`, `deles` ou `resolvido`, diff, histórico e blame) MUST agir só sobre o arquivo com aquele nome exato. Os caracteres `*`, `?`, `[` e `]` no nome MUST NOT ser lidos como padrão, e nenhum outro arquivo do repositório pode mudar, no disco ou no índice, por causa da ação.

#### Scenario: Descartar arquivo com colchetes no nome
- **WHEN** `a1.txt` é rastreado e tem uma edição não commitada, `a[0-9].txt` foi marcado com `git add -N`, e a pessoa tecla `x` duas vezes em `a[0-9].txt`
- **THEN** só `a[0-9].txt` é apagado; `a1.txt` continua no disco com a edição e no índice como estava

#### Scenario: Stage de arquivo com asterisco no nome
- **WHEN** `x*.ts` e `xy.ts` estão modificados fora do stage e a pessoa põe `x*.ts` em stage
- **THEN** só `x*.ts` vai para o stage; `xy.ts` continua fora dele

#### Scenario: Descartar arquivo rastreado com colchetes no nome
- **WHEN** `a1.txt` e `a[0-9].txt` são rastreados e os dois têm edições não commitadas, e a pessoa descarta `a[0-9].txt`
- **THEN** só `a[0-9].txt` volta ao conteúdo do índice; `a1.txt` mantém a edição

#### Scenario: Comando com a opção
- **WHEN** o painel roda um comando git pela função `git()` de `hooks/git.ts`, inclusive pelas funções que recebem um caminho (stage, unstage, descarte, conflitos, diff, histórico, blame e a contagem de linhas dos não rastreados)
- **THEN** o argv começa com `git --literal-pathspecs`, seguido do subcomando e dos argumentos de antes
