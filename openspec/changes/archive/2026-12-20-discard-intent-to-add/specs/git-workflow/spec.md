## MODIFIED Requirements

### Requirement: Descartar alteração
A tecla `x` num arquivo fora do stage SHALL descartar as mudanças dele, com dois toques. Num arquivo novo, o descarte o apaga: tanto um não rastreado (`??`) quanto um marcado com `git add -N`, que também sai do índice. O git mostra este último como ` A`, ou como ` R` quando o reconhece como a renomeação de um arquivo rastreado apagado da árvore; nesse caso só o arquivo novo é apagado, e o antigo continua listado como apagado (` D`). O descarte MUST NOT deixar com 0 byte um arquivo que tinha conteúdo, e MUST NOT tocar no que está em stage nem no índice de outros arquivos. Nos arquivos novos, a tecla do rodapé diz `apagar`, o primeiro toque mostra `apagar? x de novo` na linha e no rodapé e, depois, o aviso diz `<arquivo> apagado`; nos demais, `descartar`, `descartar? x de novo` e `<arquivo> voltou ao índice`. Se o comando do git falhar, o painel mostra o erro, não diz `apagado`, e a lista relida mostra o arquivo como ele ficou.

#### Scenario: Descarte confirmado
- **WHEN** a pessoa tecla `x` duas vezes em `a.ts` modificado
- **THEN** `a.ts` volta ao conteúdo do índice

#### Scenario: Arquivo marcado com git add -N
- **WHEN** `novo.txt` tem conteúdo, foi marcado com `git add -N` e aparece como ` A`, e a pessoa tecla `x` duas vezes nele
- **THEN** `novo.txt` é apagado e sai do índice, some da lista, e o aviso diz `novo.txt apagado`

#### Scenario: Confirmação de um arquivo novo
- **WHEN** a pessoa tecla `x` uma vez em `novo.txt` com status ` A` ou `??`
- **THEN** a linha e o rodapé mostram `apagar? x de novo` e nada é apagado ainda

#### Scenario: Não rastreado apagado
- **WHEN** a pessoa tecla `x` duas vezes em `solto.txt` com status `??`
- **THEN** `solto.txt` é apagado e o aviso diz `solto.txt apagado`

#### Scenario: Renomeação marcada com git add -N
- **WHEN** `antigo.txt`, rastreado, foi movido para `novo.txt`, que foi marcado com `git add -N` e aparece como ` R antigo.txt -> novo.txt`, e a pessoa tecla `x` duas vezes em `novo.txt`
- **THEN** `novo.txt` é apagado e sai do índice, e `antigo.txt` continua na lista como apagado (` D`)

#### Scenario: Falha ao apagar
- **WHEN** o `git rm` de um arquivo ` A` falha
- **THEN** o painel mostra o erro do git, não diz `apagado`, e o arquivo continua na lista

#### Scenario: Arquivo adicionado e depois modificado
- **WHEN** `b.ts` foi posto em stage como novo e depois modificado (`AM`), e a pessoa tecla `x` duas vezes nele
- **THEN** `b.ts` volta ao conteúdo em stage, e a entrada dele no índice não muda
