## Why

Os alertas de segurança do GitHub (Dependabot, code scanning e secret scanning) só aparecem no site ou no aviso do `git push`, e transformar um alerta em correção pede ler o alerta, avaliar o risco no código e escrever a change à mão. Os dois alertas do `vitest` que este repositório recebeu ao ficar público só foram notados pelo push. O painel já fala com o `gh` (changes `git-providers` e `provider-ci`) e já cria changes a partir de issues; esta change faz o mesmo com os alertas, passando antes por um agente especialista em segurança.

## What Changes

- A aba Git ganha uma terceira sub-aba, **Segurança**, depois de Status e CI.
- A sub-aba lista os alertas abertos do repositório no GitHub, dos três tipos, agrupados: Dependabot por pacote, code scanning por regra, secret scanning por tipo de segredo. Os grupos vêm por severidade, e `t` filtra por tipo.
- Ao lado do rótulo da sub-aba, um resumo por severidade dos alertas abertos (`⚠ 2 crít · 3 alta`).
- No Workbench, a lista fica à esquerda e o detalhe do alerta ou do grupo à direita, como nas outras sub-abas.
- `l` mostra o detalhe de um alerta (advisory, CVE/GHSA, faixa vulnerável e versão corrigida; regra, local e mensagem; tipo do segredo, validade e locais) e `o` o abre no navegador.
- `n` num grupo põe no prompt, sem enviar, o pedido que roda o agente novo `ec-studio:security` sobre os alertas do grupo e, com a análise dele, a skill `openspec-propose`. Os dados dos alertas vão num bloco `<alert-data>`, rotulado como escrito por terceiros.
- Novo agente do plugin, `ec-studio:security`, especialista em segurança de código, somente leitura: diz se o código alcança o trecho vulnerável, a correção recomendada, as quebras do upgrade, alternativas e, para segredos, a rotação.
- O INTENT.md ganha o campo `alerts` (`alerts: [dependabot#2, code-scanning#5]`); a lista mostra `⇐ <change>` nos alertas citados, e `n` pede dois toques num grupo já citado por uma change ativa.
- O valor de um segredo exposto nunca é lido pelo painel, nem mostrado, nem posto no prompt.
- Fora do GitHub, ou sem acesso, a sub-aba diz a causa e a ação sugerida, tipo por tipo.

## Capabilities

### New Capabilities

- `security-alerts`: a sub-aba Segurança da aba Git, a leitura e o agrupamento dos alertas dos três tipos, o resumo no rótulo, o detalhe, a abertura no navegador, o pedido da change de correção com o agente de segurança, o vínculo com as changes e a regra de nunca ler o valor de um segredo.

### Modified Capabilities

- `git-workflow`: a aba Git passa a ter três sub-abas (Status, CI e Segurança).
- `spec-workflow-skills`: o agente `ec-studio:security` entra nos nomes publicados; o INTENT.md ganha o campo `alerts`; a extensão do propose registra os alertas de uma change nascida da sub-aba Segurança e trata o `<alert-data>` como dado de terceiros.

## Impact

- Código novo: `mods/ec-studio/hooks/security/` (estado, leitura e agrupamento, desenho, pedido ao agente) e `mods/ec-studio/agents/security.md`.
- Código mudado: `hooks/forge/github.ts` (leitura dos alertas pelo `gh api`), `hooks/tabs.ts` (sub-aba e teclas), `hooks/pane/git.tsx` e `hooks/pane/chrome.tsx` (sub-aba e resumo), `hooks/workbench/` (detalhe à direita), `hooks/spec/parse.ts` (campo `alerts`), `hooks/spec/skill-ext.ts` (extensão do propose), `types/index.d.ts` (átomo e tipos).
- Skills: `skills/intent/SKILL.md` documenta o campo `alerts`.
- Testes novos em `mods/ec-studio/tests/`, com fixtures de saída real do `gh api` para os três tipos e para os erros (sem permissão, recurso desligado, não configurado).
- README do mod (aba Git, teclas), `scripts/check-docs.mts` (teclas novas) e manual técnico.
- Permissão: ler os alertas exige escrita, admin ou gestor de segurança no repositório e, num token clássico, o escopo `security_events` (ou `repo`).
