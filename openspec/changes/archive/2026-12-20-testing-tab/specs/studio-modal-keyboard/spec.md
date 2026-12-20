## MODIFIED Requirements

### Requirement: Atalhos do prompt
Do prompt, os atalhos SHALL ser acordes `ctrl+x <dígito>`:
- `ctrl+x 0` abre o painel (se fechado ou recolhido) e entra no CODE;
- `ctrl+x 1` a `ctrl+x 6` vão às abas Arquivos, Diffs, Git, Specs, Projeto e Testes;
- `ctrl+x 7` abre ou fecha o Workbench.

O atalho de uma aba escondida troca a aba e continua em NORMAL. O de uma aba já à mostra entra no CODE. Os atalhos MUST NOT usar `alt+<dígito>`.

#### Scenario: Aba escondida
- **WHEN** o painel mostra a aba Arquivos e a pessoa tecla `ctrl+x 3` no prompt
- **THEN** o painel passa à aba Git e o foco continua no prompt

#### Scenario: Aba à mostra
- **WHEN** o painel mostra a aba Git e a pessoa tecla `ctrl+x 3`
- **THEN** o painel entra em CODE na aba Git

#### Scenario: Aba Testes pelo prompt
- **WHEN** o painel mostra a aba Arquivos e a pessoa tecla `ctrl+x 6` no prompt
- **THEN** o painel passa à aba Testes e o foco continua no prompt

#### Scenario: Workbench pelo prompt
- **WHEN** o Workbench está fechado e a pessoa tecla `ctrl+x 7` no prompt
- **THEN** o Workbench abre

### Requirement: Instalação dos atalhos
O `scripts/install-keybindings.sh` SHALL juntar ao `~/.claude/keybindings.json` os atalhos do ec-studio, sem apagar os que já existem e guardando um `.bak`. Quando uma dessas teclas já faz outra coisa, o script MUST avisar sem sobrescrever. A opção `--prune` tira os atalhos de `ec-ide` e `ec-spec`, antes de qualquer outra mudança. O `ctrl+x 6` ligado à ação que o Workbench usava antes desta versão é do próprio ec-studio: com `ctrl+x 7` livre, o script o troca pela ação da aba Testes e liga `ctrl+x 7` ao Workbench, dizendo o que mudou. Com `ctrl+x 7` ocupado, ele não mexe em nenhuma das duas teclas e avisa. Rodar o script de novo sobre um arquivo já migrado não muda nada nem grava `.bak`.

#### Scenario: Tecla ocupada
- **WHEN** `ctrl+x 6` já está ligado a outra ação no `keybindings.json`
- **THEN** o script avisa o conflito e não altera essa tecla

#### Scenario: Atalho antigo do Workbench
- **WHEN** o `keybindings.json` tem `ctrl+x 6` ligado à ação do Workbench das versões anteriores, e `ctrl+x 7` livre
- **THEN** o script liga `ctrl+x 6` à ação da aba Testes e `ctrl+x 7` à do Workbench, guarda o `.bak` e diz `ctrl+x 6 agora abre a aba Testes; o Workbench passou para ctrl+x 7`

#### Scenario: ctrl+x 7 do ec-spec
- **WHEN** `ctrl+x 6` é o atalho antigo do Workbench, `ctrl+x 7` ainda está ligado ao atalho antigo do `ec-spec`, e o script roda sem `--prune`
- **THEN** o script avisa o conflito em `ctrl+x 7`, sugere `--prune`, e não altera `ctrl+x 6` nem `ctrl+x 7`

#### Scenario: ctrl+x 7 do ec-spec com --prune
- **WHEN** a mesma situação, com `--prune`
- **THEN** o atalho do `ec-spec` sai, `ctrl+x 6` passa à aba Testes e `ctrl+x 7` ao Workbench

#### Scenario: ctrl+x 7 ocupado por outra coisa
- **WHEN** `ctrl+x 6` é o atalho antigo do Workbench e `ctrl+x 7` está ligado a uma ação que não é do ec-studio nem do `ec-spec`
- **THEN** o script não altera as duas teclas e diz `ctrl+x 7 está ocupado: o Workbench continua em ctrl+x 6 e a aba Testes fica sem atalho do prompt; libere ctrl+x 7 e rode de novo`

#### Scenario: ec-spec depois da migração
- **WHEN** `ctrl+x 6` já é da aba Testes, `ctrl+x 7` ainda é o atalho do `ec-spec`, e o script roda sem `--prune`
- **THEN** o script avisa o conflito em `ctrl+x 7`, sugere `--prune`, e não altera essa tecla

#### Scenario: Segunda execução
- **WHEN** o `keybindings.json` já tem `ctrl+x 6` na aba Testes e `ctrl+x 7` no Workbench
- **THEN** o script não muda o arquivo e não grava `.bak`

## ADDED Requirements

### Requirement: Teclas da aba Testes
Em CODE, na aba Testes, SHALL valer `t` roda todos os testes, `a` roda os do arquivo do cursor, `x` roda só os que falharam na última execução, `c` roda todos com cobertura, `f` filtro, `e` Helix no arquivo do cursor, e `y` (ou `@`) envia ao agente a falha do cursor. `r` relê o histórico. `[` e `]` trocam a sub-aba, como nas abas Specs e Projeto. Em qualquer aba, a tecla `6` leva à aba Testes. Nenhuma dessas teclas pede dois toques, porque nenhuma apaga nada. A exceção é a primeira execução de um `qualidade/config.json` que o painel não gravou (spec `test-management`).

#### Scenario: t na aba Testes
- **WHEN** a pessoa tecla `t` em CODE na aba Testes, sem nenhuma execução em andamento
- **THEN** a suíte do projeto começa a rodar, sem pedir confirmação

#### Scenario: Tecla 6 no CODE
- **WHEN** a pessoa está em CODE na aba Git e tecla `6`
- **THEN** o painel passa à aba Testes e continua em CODE

#### Scenario: Teclas na ajuda
- **WHEN** a pessoa abre a ajuda (`0`) na aba Testes
- **THEN** a ajuda lista `t`, `a`, `x`, `c`, `f`, `e` e `y` como teclas da aba, e `l`, `r`, `[`, `]` e `6` nas teclas comuns, com as palavras da tabela de teclas
