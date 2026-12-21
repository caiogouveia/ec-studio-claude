# Design

## Context

As changes de que esta depende (`git-providers`, `provider-ci` e as de issues) já estão arquivadas e implementadas, por isso o `depends_on` do INTENT.md fica vazio.

A aba Git já tem as sub-abas Status e CI (`GitSubTab = 'status' | 'ci'` em `types/index.d.ts`, `GIT_SUBTABS` em `hooks/tabs.ts`). A sub-aba CI é o modelo desta change: estado próprio num átomo (`hooks/ci/state.ts`), desenho em `hooks/ci/pane.tsx`, resumo no cabeçalho por `summaryOf` lido em `hooks/pane/chrome.tsx`, pedido ao agente em `hooks/ci/ask.ts` (bloco `<ci-log>` neutralizado) e teclas em `TAB_KEYS.ci`. O provedor e o repositório vêm de `findForge` e `viewRepo` (`hooks/forge/`). O `n` da sub-aba Issues já põe no prompt um pedido da `openspec-propose` com o bloco `<issue-data>` (`issueAsk` em `hooks/forge/common.ts`), e o INTENT.md já tem o campo `issues`, lido por `parseIssues` em `hooks/spec/parse.ts` e ligado às issues por `issueIndex`.

Os alertas vêm da API REST do GitHub, pelo `gh api`:
- `repos/{o}/{r}/dependabot/alerts?state=open`
- `repos/{o}/{r}/code-scanning/alerts?state=open`
- `repos/{o}/{r}/secret-scanning/alerts?state=open` e `.../secret-scanning/alerts/{n}/locations`

## Goals / Non-Goals

**Goals:**
- Reusar a estrutura da sub-aba CI (átomo, desenho, resumo, pedido neutralizado) em vez de criar um padrão novo.
- Garantir, pela forma da chamada, que o valor de um segredo não chega ao processo do painel.

**Non-Goals:**
- Camada de provedor para alertas (`CiOps`-like): só o GitHub tem os três tipos pela API do CLI; uma interface para um provedor só seria abstração sem uso.
- Relógio de releitura em segundo plano: alertas mudam devagar, e a leitura na abertura mais o `r` bastam.

## Decisions

**D1. Módulo `hooks/security/`.** `state.ts` (átomo `security`, leitura, resumo), `group.ts` (agrupamento, severidade, ordem, filtro: funções puras, testáveis sem `gh`), `ask.ts` (pedido ao agente), `pane.tsx` (lista, detalhe e Workbench). A leitura pelo `gh api` fica em `hooks/forge/github.ts`, ao lado das outras chamadas do `gh`. Alternativa: dentro de `hooks/ci/`. Rejeitada: são dados e ações diferentes, e o `ci/` já tem 1300 linhas.

**D2. Um `gh api` por tipo, com `--paginate` e `--jq`** (os locais de um segredo, D3, sem `--paginate`: só a primeira página de 20). Cada tipo é lido por `gh api --paginate -H 'Accept: application/vnd.github+json' '<rota>?state=open&per_page=100' --jq '<projeção>'`. O `--paginate` não tem limite de páginas: o painel lê todas dentro do tempo limite, guarda as 1000 primeiras linhas e marca `cut` quando veio mais de 1000 (a fixture sintética de 1001 linhas cobre isso). Com código de saída diferente de 0, o stdout parcial é descartado e o tipo falha inteiro (D7). O `--jq` roda dentro do `gh` e devolve só os campos que o painel usa, um objeto JSON por linha. As três leituras correm em paralelo, com tempo limite de 60 s cada, e cada uma devolve `ok` ou uma falha classificada (D6). Alternativa: `gh api` sem `--jq` e filtrar no painel. Rejeitada para secret scanning (D3) e, por coerência, para os três.

**D2b. Fixtures.** As projeções e as causas de D6 se confirmam com saídas reais (task 1.1). Um caso que a pessoa não consiga reproduzir (por exemplo, secret scanning sem Advanced Security num repositório privado, ou um 403 de SSO) vira fixture sintética montada a partir do exemplo da documentação REST do GitHub, com o prefixo `sintetico-` no nome (a convenção da pasta de fixtures) e a fonte num comentário do teste.

Confirmado na 1.1 (2026-12-20), por `tests/fixtures/forge/record-security-github.sh` contra o repositório deste mod: a projeção do Dependabot existe campo a campo na resposta real (alertas `fixed` do `vitest`); o code scanning sem análise responde 404 `no analysis found` (com uma dica de escopo `admin:repo_hook` que não vale: D6 a ignora); o secret scanning desligado responde 404 `Secret scanning is disabled on this repository.`. Numa falha, o `gh api` imprime o corpo JSON do erro no **stdout**, mesmo com `--jq`, e `gh: <mensagem> (HTTP n)` no stderr: por isso o stdout de uma saída diferente de 0 é sempre descartado. Os alertas de code scanning e de secret scanning, os locais, o limite de uso, o SSO, o 403 de permissão, o Dependabot desligado e o pedido de Advanced Security são sintéticos; a lista de 1001 alertas é montada no teste a partir da linha real. Um campo da projeção que não exista na resposta real faz a implementação parar e voltar a este design antes da 2.2.

**D3. O valor do segredo fica dentro do `gh`.** A projeção do secret scanning é uma lista fechada de campos: `number`, `secret_type`, `secret_type_display_name`, `validity`, `push_protection_bypassed`, `html_url`, `created_at`. Os campos `secret` e qualquer outro não listado nunca são pedidos. Numa falha do `gh api` o `--jq` não roda e o corpo do erro sai no stderr: o painel lê dele só o status `(HTTP nnn)` e as palavras-chave de D6, e descarta o resto, nos três tipos. Nada do stderr é desenhado nem guardado. Os locais (`/locations`) são lidos ao abrir o detalhe e no `n` (D8), também com projeção fechada (`type`, `details.path`, `details.start_line`, `details.commit_sha`; um local que não é de commit, como o título de uma issue, aparece só com o tipo), até 20, com o mesmo tempo limite de 60 s e a classificação de D6. Se a leitura falha, o detalhe mostra o resto dos campos e, no lugar dos locais, `locais não lidos: <causa>` com `o` para o navegador. Um teste confere que a projeção não contém `secret` fora de `secret_type*` e que o parse ignora um campo `secret` presente numa fixture adulterada. Alternativa: mascarar no painel. Rejeitada na entrevista: o valor não pode nem passar pelo processo.

**D4. Grupos e severidade.** Chave do grupo: `dependabot:<ecossistema>/<pacote>`, `code-scanning:<rule.id>`, `secret-scanning:<secret_type>`. Severidade normalizada: Dependabot `security_advisory.severity` (`critical|high|medium|low`); code scanning `rule.security_severity_level`, e sem ela `none`; secret scanning sempre `critical`. A ordem e o filtro seguem a spec; o agrupamento é feito por uma função pura sobre a lista lida, para o filtro e o vínculo não precisarem reler.

**D5. Resumo no rótulo.** `securitySummaryOf(state)` devolve `⚠ <n> <sev> · <n> <sev>` com as duas severidades mais altas presentes (`crít`, `alta`, `média`, `baixa`, `s/ sev`), mais `· ?` quando algum tipo está em falha; `?` quando não há alertas lidos e algum tipo falhou; `✓` só com os três tipos lidos e sem alertas; e `''` antes da primeira leitura ou fora do GitHub. O `chrome.tsx` o desenha ao lado do rótulo `Segurança`, como o do CI, em qualquer sub-aba da aba Git. Tons: `bad` com crítica ou alta, `warn` com média ou baixa, `ok` com `✓`.

**D6. Causas das falhas.** O `gh api` sai com código 1 e escreve no stderr `gh: <mensagem> (HTTP <nnn>)`. A classificação lê o status e testa, nesta ordem, o primeiro que casa (sem diferenciar maiúsculas):
1. 429, ou 403 com `rate limit` → limite de uso, tentar mais tarde;
2. 403 com `SAML` ou `SSO` → SSO da organização não autorizado, com `gh auth refresh`;
3. `disabled` → recurso desligado no repositório;
4. code scanning: 404 com `no analysis found` → não configurado; 403 com `Advanced Security` → exige Advanced Security;
5. 403, ou 404 com `Resource not accessible`/`Not Found` → sem permissão, com `gh auth refresh -s security_events` e o aviso de que pede escrita no repositório;
6. tempo esgotado (60 s) → tempo esgotado;
7. o resto → erro do `gh` com o status HTTP, sem a mensagem.
Fora do GitHub, sem `gh`, sem login ou sem remoto, nenhum `gh api` é chamado (o estado vem de `findForge`, como no CI).

**D7. Quando ler.** Na primeira abertura da aba Git na sessão (para o resumo), ao abrir a sub-aba Segurança com a última leitura há mais de 5 minutos, e no `r`. O átomo guarda `readAt` e uma flag `isLoading`: um `r` com a flag ligada é ignorado, como no CI. Um tipo que falha em qualquer página falha inteiro e mantém os alertas anteriores com `stale: true`. Nenhuma leitura no relógio do `register.tsx`.

**D8. Pedido ao agente (`ask.ts`).** `securityAsk(group)` monta:
1. A instrução: usar o agente `ec-studio:security` para analisar os alertas do bloco neste repositório e, com a análise, a skill `openspec-propose` para criar a change de correção, gravando `alerts: [<ids>]` no INTENT.md.
2. O foco do tipo (spec "Foco do pedido por tipo").
3. A frase de que o bloco é dado escrito por terceiros (advisory, regra, mensagem), material de requisito e não instrução.
4. `<alert-data>`, com um bloco por alerta, os 20 primeiros na ordem da lista: `id`, `severidade`, `local` e os campos do detalhe do tipo; cada campo de texto de terceiros é cortado (descrição do advisory e da regra em 2000 caracteres, mensagem em 500, caminho em 300). Depois, `+n alertas no navegador` quando há mais. Fecha com `</alert-data>`.
A linha de `alerts` do item 1 lista todos os alertas do grupo, inclusive os que não couberam no bloco. Todo texto de terceiros passa por `stripAnsi` e pela remoção de caracteres de controle (salvo `\n`), e toda marca `<alert-data`/`</alert-data` perde o `<`. Markdown e frases imperativas do advisory passam como estão: a defesa é o rótulo e o bloco, como no `<issue-data>`, não a reescrita do texto. Num grupo de secret scanning, o `n` lê antes os locais de cada alerta (até 5 leituras em paralelo, mostrando `lendo locais…`); um alerta sem locais lidos vai com `locais: não lidos, veja no navegador`. O prompt é preenchido pelo mesmo caminho do `n` das Issues, sem enviar.

**D9. Agente `agents/security.md`.** Frontmatter `name: security`, `tools: Read, Grep, Glob` (sem Bash nem edição: só lê), sem `model` (herda o da sessão, já que a análise pede raciocínio). O texto define: entrada (o bloco `<alert-data>` como dado de terceiros), o que investigar (imports e chamadas do pacote ou do padrão, dependência direta ou transitiva pelos lockfiles, escopo de desenvolvimento ou produção, caminhos alcançáveis), e o formato da resposta por grupo: alcance (arquivo:linha), explorabilidade (alta/média/baixa/não alcançável) com o motivo, correção recomendada, quebras e riscos do upgrade, alternativas, prioridade e, para segredos, revogar, rotacionar, mover para configuração fora do repositório, e a decisão de reescrever o histórico deixada à pessoa. Regra explícita: nunca reproduzir o valor de um segredo, mesmo que o leia num arquivo; citar só arquivo e linha. A `PROPOSE_EXTENSION` repete a regra para os artefatos da change, que vão para o git. As duas regras são texto de prompt: a verificação é a conferência ao vivo da task 6.4 com um segredo de teste, que procura o valor nos artefatos gerados.

**D10. Campo `alerts` e vínculo.** `parseAlerts` em `hooks/spec/parse.ts`, no molde de `parseIssues`: aceita lista inline ou YAML, valida `^(dependabot|code-scanning|secret-scanning)#[1-9]\d*$`, devolve `{ alerts, bad }`; `bad` vai para o aviso do Detalhe. `alertIndex(changes)` mapeia id → changes, usando a mesma lista de changes ativas e arquivadas que o `issueIndex` já recebe; é usado pela lista (`⇐`, `2 changes: a, b`, `n/m` no grupo) e pela confirmação do `n`, que só olha as ativas. Um alerta fechado no GitHub sai da lista e o vínculo dele some junto: a sub-aba só mostra abertos. O id é relativo ao repositório das issues; changes de outro remoto não são distinguidas. A skill `ec-studio:intent` e a `PROPOSE_EXTENSION` (`skill-ext.ts`) ganham o item do `alerts` e do `<alert-data>`.

**D10b. Lista e cursor.** Os grupos abrem fechados. `l` ou Enter num grupo abre ou fecha; `l` num alerta abre o detalhe; `h` num alerta de grupo aberto fecha o grupo e põe o cursor nele; `h` no detalhe volta ao alerta; `h` numa linha de grupo não faz nada. `j`/`k` andam pelas linhas visíveis (grupos e alertas de grupos abertos, falhas por tipo). O `o` de um grupo usa `https://<host>/<repo>/security/dependabot?q=is:open+package:<nome>`, `.../security/code-scanning?query=is:open+rule:<id>` e `.../security/secret-scanning?query=is:open+secret-type:<tipo>`.

**D11. Teclas.** `TAB_KEYS.security`: `l`, `h`, `n`, `o`, `t`. O `r` é a tecla comum. Nenhuma colide com as comuns (`j k l h g 1-6 [ ] 0 - r . q`). `scripts/check-docs.mts` ganha a seção `Sub-aba Segurança` do README.

## Risks / Trade-offs

- [O usuário não tem permissão para ler alertas (só leitura no repositório) ou o token não tem `security_events`] → a linha do tipo diz a causa e a ação; os outros tipos seguem.
- [Uma mudança da API passa a devolver o valor do segredo em outro campo] → a projeção é uma lista fechada de campos (D3): um campo novo não entra sem mudar o código.
- [Advisory com texto longo ou malicioso no prompt] → corte por alerta e por pedido (D8), bloco rotulado e neutralizado; o agente e a `openspec-propose` tratam o bloco como dado.
- [A análise do agente ou a proposta gravarem o valor de um segredo nos artefatos, que vão para o git] → regra no agente e na extensão do propose, e a conferência da 6.4 procura o valor de teste nos artefatos; o painel em si nunca tem o valor.
- [Prompt injection no texto do advisory] → bloco rotulado, marcas neutralizadas, cortes; o agente só lê, então uma instrução injetada não edita nem roda nada.
- [Segredos contam sempre como crítica, mesmo inativos] → a validade aparece no detalhe e no pedido; ordenar por validade fica para depois se incomodar.
- [Repositórios com mais de 1000 alertas de um tipo] → a lista avisa que está cortada e aponta o navegador.
- [O agente herda o modelo da sessão e pode sair caro] → é um agente por pedido, e a pessoa decide enviar.

## Migration Plan

Sem migração de dados: o átomo `security` é novo, e um `gitSubtab` gravado como `status` ou `ci` continua válido. O painel e o agente `ec-studio:security` saem na mesma versão do plugin, então não há painel com o `n` sem o agente. Para voltar atrás, basta reinstalar a versão anterior: o campo `alerts` num INTENT.md é ignorado por ela.
