# git-worktrees Specification

## Purpose

Gestão das worktrees do repositório dentro da aba Git do ec-studio: ver, criar e remover worktrees ligadas a branches sem sair do painel.

## Requirements

### Requirement: Lista de worktrees
A aba Git SHALL ter uma seção Worktrees que lista cada worktree com o caminho compacto, o branch e se está limpa ou suja. A principal e a da sessão atual vêm marcadas.

#### Scenario: Duas worktrees
- **WHEN** o repositório tem a principal e `../app-feat-x` no branch `feat/x`
- **THEN** a seção lista as duas, com a principal marcada

### Requirement: Criar worktree
A tecla `n` com o cursor na seção Worktrees, ou o clique em `nova worktree`, SHALL abrir um campo para o nome do branch. Enter cria uma worktree ao lado da pasta do repositório, num branch novo ou no branch existente com esse nome.

#### Scenario: Branch novo
- **WHEN** a pessoa digita `feat/y` e tecla Enter
- **THEN** uma worktree é criada no branch novo `feat/y` e aparece na lista

### Requirement: Remover worktree
A tecla `z` numa worktree SHALL removê-la com dois toques. A principal e a da sessão atual MUST NOT ser removidas. Uma worktree suja pede um segundo par de toques (`forçar?`).

#### Scenario: Tentar remover a principal
- **WHEN** a pessoa tecla `z` na worktree principal
- **THEN** o painel avisa que a principal não se remove

### Requirement: Lista vazia
Sem worktrees além da principal, a seção SHALL dizer isso e mostrar `n nova worktree`.

#### Scenario: Só a principal
- **WHEN** o repositório não tem worktrees extras
- **THEN** a seção mostra `nenhuma worktree além da principal · n nova worktree`
