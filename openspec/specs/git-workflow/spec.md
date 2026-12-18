# git-workflow Specification

## Purpose

Aba Git do ec-studio: o ciclo completo de versionamento sem sair do Claude Code. Cobre stage, mensagem de commit gerada por IA ciente da change do OpenSpec, commit, sincronização, stash, branches, merge, rebase, descarte, resolução de conflitos e últimos commits.

## Requirements

### Requirement: Stage e unstage
A aba Git SHALL listar os arquivos modificados em duas seções, em stage e fora do stage. `l` ou clique num arquivo alterna o stage dele. `a` põe tudo em stage, e `u` tira tudo do stage.

#### Scenario: Stage de um arquivo
- **WHEN** a pessoa tecla `l` em `src/a.ts`, que está fora do stage
- **THEN** `src/a.ts` passa à seção em stage

### Requirement: Mensagem de commit com IA ciente da change
A tecla `m` SHALL gerar uma mensagem de commit a partir do diff em stage, no padrão Conventional Commits e em pt-BR, e pô-la no campo da mensagem para revisão. Quando há uma change do OpenSpec em execução, ou uma cujo branch `feat/<change>` é o atual, o pedido MUST incluir o nome e o objetivo da change. A mensagem MUST NOT citar Claude, IA ou coautoria.

#### Scenario: Commit no branch da change
- **WHEN** o branch atual é `feat/add-export` e a pessoa tecla `m`
- **THEN** o campo recebe uma mensagem que reflete o diff e o objetivo da change `add-export`, sem trailer de coautoria

#### Scenario: Nada em stage
- **WHEN** a pessoa tecla `m` sem nada em stage
- **THEN** o painel avisa que não há nada em stage e não chama o modelo

### Requirement: Commit e sincronização
A tecla `i` SHALL ir ao campo da mensagem, onde Enter commita. Fora do campo:
- `c` commita;
- `s` faz push (com `--set-upstream` quando o branch não tem upstream);
- `t` faz fetch;
- `p` faz pull com merge, sem rebase.

Cada ação avisa o resultado, e uma falha mostra a primeira linha do erro.

#### Scenario: Push de branch novo
- **WHEN** a pessoa tecla `s` num branch sem upstream
- **THEN** o branch é publicado no `origin` com upstream configurado

### Requirement: Stash
A tecla `w` SHALL guardar as mudanças em stash, ou aplicar e remover a mais recente (`pop`) quando não há mudanças. A seção de stash SHALL listar as entradas, e por ela se aplica, faz `pop` ou descarta (dois toques) cada uma.

#### Scenario: Guardar e recuperar
- **WHEN** a pessoa tecla `w` com mudanças e depois `w` de novo com a árvore limpa
- **THEN** as mudanças vão para o stash e depois voltam

### Requirement: Branches
A aba SHALL ter uma seção de branches com estas ações:
- `n` cria um branch e troca para ele;
- `b` troca para um branch local ou remoto, criando o local que acompanha o remoto;
- a ação `renomear`, na linha do branch atual (`l` ou clique), renomeia o branch atual;
- `d` deleta o branch do cursor (dois toques) com `-d` e, se o git recusar por não estar mesclado, oferece `-D` com outro par de toques.

O branch atual MUST NOT ser deletado.

#### Scenario: Branch não mesclado
- **WHEN** a pessoa confirma `d` num branch não mesclado
- **THEN** o painel avisa que o branch não está mesclado e mostra `forçar? d de novo`, que deleta com `-D`

### Requirement: Merge e rebase
A tecla `v` no branch do cursor SHALL oferecer merge padrão, `--no-ff`, `--squash`, `--ff-only` e rebase do branch atual sobre ele. A escolha pede confirmação de dois toques. Num conflito, a aba passa ao estado de operação interrompida.

#### Scenario: Merge squash
- **WHEN** a pessoa escolhe `--squash` para `feat/x` e confirma
- **THEN** as mudanças de `feat/x` ficam em stage no branch atual, sem commit de merge

### Requirement: Descartar alteração
A tecla `x` num arquivo fora do stage SHALL descartar as mudanças dele, com dois toques. Num arquivo novo não rastreado, o descarte o apaga. O descarte MUST NOT tocar no que está em stage.

#### Scenario: Descarte confirmado
- **WHEN** a pessoa tecla `x` duas vezes em `a.ts` modificado
- **THEN** `a.ts` volta ao conteúdo do índice

### Requirement: Operação interrompida e conflitos
Durante merge, rebase, cherry-pick ou revert interrompido, a aba SHALL mostrar uma faixa com:
- `continuar` (`o`), sem abrir editor;
- `pular`, só em rebase;
- `abortar` (`z`, dois toques).

Cada arquivo em conflito ganha `helix`, `nosso`, `deles` (dois toques), `agente` e `resolvido`. `resolvido` MUST recusar enquanto houver marcadores de conflito no arquivo.

#### Scenario: Resolver com o agente
- **WHEN** a pessoa aciona `agente` em `a.ts` em conflito
- **THEN** o Claude recebe o pedido de resolver o conflito de `a.ts`, com o tipo de operação e os dois lados

#### Scenario: Marcadores restantes
- **WHEN** a pessoa aciona `resolvido` num arquivo que ainda tem `<<<<<<<`
- **THEN** o painel recusa e avisa que ainda há marcadores

### Requirement: Últimos commits
A aba SHALL mostrar os 10 últimos commits do branch atual, com hash curto, assunto e tempo relativo. Os ainda não enviados ao upstream ficam marcados.

#### Scenario: Commit não enviado
- **WHEN** o branch está um commit à frente do upstream
- **THEN** o commit mais recente aparece marcado como não enviado

### Requirement: Sem repositório git
Sem o `git` instalado, ou fora de um repositório, a aba Git SHALL dizer a causa e o que fazer (`git init`), sem afetar as outras abas.

#### Scenario: Pasta sem git
- **WHEN** a sessão está numa pasta que não é repositório
- **THEN** a aba Git sugere `git init`
