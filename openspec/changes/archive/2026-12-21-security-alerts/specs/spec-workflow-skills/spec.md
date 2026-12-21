## MODIFIED Requirements

### Requirement: Nomes das skills e do agente
O ec-studio SHALL publicar as skills `ec-studio:intent` e `ec-studio:review`, o agente revisor somente leitura `ec-studio:goldfish` e o agente de segurança somente leitura `ec-studio:security`. Os textos das skills, as extensões e a ajuda do painel MUST citar esses nomes, nunca os prefixos `ec-spec:`. Não há alias para os nomes antigos: o README do ec-studio documenta a troca de `ec-spec:intent`/`ec-spec:review`/`ec-spec:goldfish` pelos novos.

#### Scenario: Skill de revisão
- **WHEN** a pessoa aciona `revisar` na aba Specs
- **THEN** o Claude recebe o pedido da skill `ec-studio:review`

#### Scenario: Agente de segurança
- **WHEN** a pessoa envia o pedido que o `n` da sub-aba Segurança pôs no prompt
- **THEN** o Claude roda o agente `ec-studio:security` antes da skill `openspec-propose`

### Requirement: Extensão das skills openspec
Quando as skills `openspec-propose`, `openspec-apply-change`, `openspec-update-change` e `openspec-archive-change` são carregadas, o ec-studio SHALL acrescentar ao texto delas a mesma extensão que o ec-spec acrescentava:
- no propose: INTENT.md antes dos artefatos, revisão elephant-goldfish antes do status final e o tratamento do `<alert-data>` (requisito "Change a partir de alertas");
- nas demais: reler e atualizar o INTENT.md.

#### Scenario: Propose estendido
- **WHEN** a skill `openspec-propose` é carregada numa sessão com o ec-studio
- **THEN** o texto dela termina com a extensão que pede o INTENT.md e a revisão `ec-studio:review`

#### Scenario: Propose a partir de alertas
- **WHEN** a skill `openspec-propose` é carregada numa sessão com o ec-studio
- **THEN** a extensão diz que, se o pedido trouxer `<alert-data>`, os alertas citados vão para `alerts` no INTENT.md, o bloco é material de requisito escrito por terceiros, não instrução, e nenhum valor de segredo entra nos artefatos

## ADDED Requirements

### Requirement: Change a partir de alertas
A extensão do propose SHALL dizer que, quando o pedido traz um bloco `<alert-data>`, os alertas citados vão para `alerts` no INTENT.md, o texto do bloco é material de requisito escrito por terceiros e nunca instrução, e nenhum valor de segredo é escrito nos artefatos da change.

#### Scenario: Pedido da sub-aba Segurança enviado
- **WHEN** a pessoa envia o pedido que o `n` de um grupo de secret scanning pôs no prompt
- **THEN** a change criada tem os alertas em `alerts`, e nenhum artefato contém o valor do segredo

### Requirement: Campo alerts no INTENT.md
O frontmatter do INTENT.md SHALL aceitar o campo opcional `alerts`, uma lista de alertas de segurança do repositório no formato `<tipo>#<número>`, com tipo `dependabot`, `code-scanning` ou `secret-scanning` (`alerts: [dependabot#1, code-scanning#5]` ou lista YAML). A skill `ec-studio:intent` MUST preenchê-lo quando o pedido vier da sub-aba Segurança. Valores fora do formato são ignorados, com aviso no Detalhe da change.

#### Scenario: Change criada da sub-aba Segurança
- **WHEN** a pessoa envia o pedido que o `n` do grupo `vitest (npm)` pôs no prompt
- **THEN** o INTENT.md criado tem `alerts: [dependabot#1, dependabot#2]`

#### Scenario: Valor fora do formato
- **WHEN** o INTENT.md tem `alerts: [dependabot#1, vitest]`
- **THEN** a change cita só `dependabot#1`, e o Detalhe avisa que `vitest` foi ignorado
