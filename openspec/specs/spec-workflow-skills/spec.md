# spec-workflow-skills Specification

## Purpose

Extensão do fluxo OpenSpec que o ec-studio leva ao Claude Code. Toda change nasce com um INTENT.md, que pode registrar as issues do GitHub que ela resolve, e passa por uma revisão elephant-goldfish antes da implementação.

## Requirements

### Requirement: Nomes das skills e do agente
O ec-studio SHALL publicar as skills `ec-studio:intent` e `ec-studio:review` e o agente revisor somente leitura `ec-studio:goldfish`. Os textos das skills, as extensões e a ajuda do painel MUST citar esses nomes, nunca os prefixos `ec-spec:`. Não há alias para os nomes antigos: o README do ec-studio documenta a troca de `ec-spec:intent`/`ec-spec:review`/`ec-spec:goldfish` pelos novos.

#### Scenario: Skill de revisão
- **WHEN** a pessoa aciona `revisar` na aba Specs
- **THEN** o Claude recebe o pedido da skill `ec-studio:review`

### Requirement: Extensão das skills openspec
Quando as skills `openspec-propose`, `openspec-apply-change`, `openspec-update-change` e `openspec-archive-change` são carregadas, o ec-studio SHALL acrescentar ao texto delas a mesma extensão que o ec-spec acrescentava:
- no propose: INTENT.md antes dos artefatos e revisão elephant-goldfish antes do status final;
- nas demais: reler e atualizar o INTENT.md.

#### Scenario: Propose estendido
- **WHEN** a skill `openspec-propose` é carregada numa sessão com o ec-studio
- **THEN** o texto dela termina com a extensão que pede o INTENT.md e a revisão `ec-studio:review`

### Requirement: Campo issues no INTENT.md
O frontmatter do INTENT.md SHALL aceitar o campo opcional `issues`, uma lista de números de issue do repositório `origin` (`issues: [12, 15]` ou lista YAML). A skill `ec-studio:intent` MUST preencher esse campo quando o pedido vier de uma issue, ou quando a pessoa citar issues (`#12`) no pedido. Sem issues, o campo é omitido ou fica `[]`.

#### Scenario: Change criada da sub-aba Issues
- **WHEN** a pessoa envia o pedido que a ação `nova change` da issue #7 pôs no prompt
- **THEN** o INTENT.md criado tem `issues: [7]` e o pedido original traz o título, a URL e o corpo da #7

#### Scenario: Pedido digitado citando issue
- **WHEN** a pessoa pede "resolver #12 e #15" numa nova change
- **THEN** o INTENT.md tem `issues: [12, 15]`

### Requirement: Arquivamento lembra das issues
Ao arquivar uma change com `issues` não vazio, a extensão da skill `openspec-archive-change` SHALL lembrar o Claude de citar as issues no resumo final. A extensão MUST NOT fechá-las nem comentar nelas: isso fica para a ação `fechar` da sub-aba Issues, com confirmação da pessoa.

#### Scenario: Arquivar pelo chat
- **WHEN** a pessoa arquiva pelo chat uma change com `issues: [12]`
- **THEN** o resumo do arquivamento cita a #12, e a issue continua aberta no GitHub

### Requirement: Revisão elephant-goldfish
A skill `ec-studio:review` SHALL iniciar agentes `ec-studio:goldfish` sem contexto, que só leem os artefatos da change e devolvem perguntas. Depois, responder a cada pergunta com o contexto da sessão, corrigir os artefatos e registrar tudo em `REVIEW.md`. As issues vinculadas fazem parte do material que os goldfish leem.

#### Scenario: Revisão com issue vinculada
- **WHEN** a change revisada tem `issues: [12]`
- **THEN** os goldfish recebem o título e o corpo da #12 junto com o INTENT.md, marcados como texto de terceiros
