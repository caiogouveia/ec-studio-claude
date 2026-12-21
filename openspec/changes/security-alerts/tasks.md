# Tasks

## 1. Saídas reais do gh api

- [x] 1.1 Fixtures (pela pessoa, com o `gh` logado e um repositório de teste no GitHub com Dependabot, code scanning e secret scanning ligados, e ao menos um alerta de cada tipo): gravar a saída real das três leituras de D2 e da leitura de locais de D3, já com a projeção `--jq` de D2/D3, em `mods/ec-studio/tests/fixtures/forge/gh-security-<tipo>.jsonl`, e as saídas de erro de D6 (403 sem escopo, Dependabot desligado, secret scanning desligado, code scanning sem análise) em `gh-security-<erro>.txt`. Sem dados pessoais nem valor de segredo. Pronto quando cada causa de D6 tem a sua fixture (real, ou sintética pela regra de D2b) e as projeções de D2/D3 estão confirmadas no `design.md`; um campo que não exista na resposta real para a task e volta ao design (D2b). Inclui uma fixture de 1001 alertas (sintética) para o corte.

## 2. Leitura e agrupamento

- [x] 2.1 `types/index.d.ts`: `GitSubTab` com `'security'`, os tipos `SecurityAlert` (id, tipo, número, severidade, grupo, local, campos do detalhe por tipo), `SecurityFailure` e o átomo `security` (`security-1`, com `readAt`, alertas, falhas por tipo, filtro, grupo aberto, vista, detalhe). Pronto quando `tsc` passa.
- [x] 2.2 `hooks/forge/github.ts`: `listSecurityAlerts(kind)` e `secretLocations(number)` de D2/D3, com o parse das fixtures e a classificação de D6 na ordem dada. Testes: cada fixture vira alertas ou a causa certa (incluindo um 403 com `rate limit` que não vira "sem permissão" e um 403 com `disabled` que vira "desligado"); um stderr de erro com texto qualquer não aparece em nenhum campo da falha; um teste confere que a projeção do secret scanning não pede o campo `secret` e que uma fixture adulterada com `secret` não deixa o valor em nenhum campo do alerta.
- [x] 2.3 `hooks/security/group.ts`: severidade normalizada, chave do grupo, ordem dos grupos e dos alertas, filtro por tipo e `securitySummaryOf` (D4, D5). Testes dos cenários de "Grupos de alertas", "Severidade e ordem", "Filtro por tipo" e "Resumo no rótulo" (inclusive `?` com um tipo em falha, uma severidade só e `s/ sev`), e dos tons de D5.
- [x] 2.4 `hooks/security/state.ts`: as três leituras em paralelo, a lista anterior mantida até terminar, o corte em 1000 com aviso, `readAt` e as regras de quando ler (D7). Testes: volta em menos de 5 min não relê; `r` relê; `r` durante uma leitura é ignorado; um tipo em falha não apaga os outros e mantém os seus alertas anteriores como desatualizados; a fixture de 1001 alertas mostra 1000 e o aviso; fora do GitHub, sem `gh` ou sem login nenhum `gh api` é chamado.

## 3. Vínculo com as changes

- [x] 3.1 `hooks/spec/parse.ts`: `parseAlerts` e `alertIndex` (D10); o aviso dos valores ignorados no Detalhe da change. Testes dos cenários de "Campo alerts no INTENT.md" e "Vínculo dos alertas com as changes" (ativa, arquivada, duas changes, grupo coberto em parte `1/2`).
- [x] 3.2 `hooks/spec/skill-ext.ts` (`PROPOSE_EXTENSION`): item dos alertas e do `<alert-data>`; `skills/intent/SKILL.md`: o campo `alerts` no formato e nos passos. Teste: a extensão carregada contém o item do `<alert-data>`, do `alerts` e da regra de não escrever segredos (cenários de "Change a partir de alertas" e "Propose a partir de alertas").

## 4. Agente e pedido

- [x] 4.1 `mods/ec-studio/agents/security.md` (D9): frontmatter `tools: Read, Grep, Glob`, entrada como dado de terceiros, o que investigar, formato da resposta por grupo e a regra de nunca reproduzir um segredo. O texto manda ler lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `composer.lock`, `Cargo.lock`, `go.sum`, `poetry.lock`, `uv.lock`) com Read/Grep para saber se a dependência é direta ou transitiva, e dizer "não determinado" quando o Grep não acha o uso. Pronto quando `claude --plugin-dir mods/ec-studio` lista `ec-studio:security` entre os agentes.
- [x] 4.2 `hooks/security/ask.ts`: `securityAsk(group)` de D8 (instrução, foco por tipo, rótulo de terceiros, bloco, cortes de 2000 caracteres e 20 alertas, neutralização). Testes dos cenários de "Pedido da change de correção", "Bloco dos dados dos alertas" (25 alertas: 20 no bloco, `+5`, os 25 em `alerts`; cortes por campo), "Foco do pedido por tipo", "Texto de terceiros no terminal" e "Valor do segredo nunca lido" (pedido de um segredo sem nenhum trecho dele; locais não lidos).

## 5. Sub-aba no painel

- [x] 5.1 `hooks/tabs.ts`: `GIT_SUBTABS` com Segurança, `TAB_KEYS.security` (D11) e o rodapé; `hooks/pane/chrome.tsx`: rótulo e resumo com os tons de D5; `hooks/pane/git.tsx` e `register.tsx`: a sub-aba e a primeira leitura ao abrir a aba Git. Testes: `]` de CI leva a Segurança e de Segurança a Status; `[` de Status leva a Segurança; o clique no rótulo abre a sub-aba; o resumo aparece em Status; um `gitSubtab` gravado como `ci` continua abrindo CI.
- [x] 5.2 `hooks/security/pane.tsx`: lista com grupos abertos e fechados, `⇐ change`, linhas de falha por tipo, estados vazios, fora do GitHub, detalhe dos três tipos (com os locais do segredo lidos ao abrir) e `h`. Navegação de D10b. Falha na leitura dos locais (cenário "Locais que não puderam ser lidos"). Testes dos cenários de "Grupos de alertas" (grupos fechados, `h` no alerta), "Detalhe do alerta", "Detalhe de um segredo", "Texto de terceiros no terminal", "Falha por tipo" e "Alertas nos provedores".
- [x] 5.3 Teclas: `n` com a confirmação de dois toques ("Confirmação do pedido"), pelo mesmo caminho de prompt do `n` das Issues; `o` no alerta e no grupo; `t`. Num grupo de secret scanning, `n` lê os locais antes (D8). Testes dos cenários de "Confirmação do pedido" (ativa pede dois toques, arquivada não), "Abrir no navegador" (URLs de D10b), "Teclas da sub-aba Segurança" (rodapé e ajuda) e "Locais de um segredo no pedido".
- [x] 5.4 Workbench: lista à esquerda e detalhe do alerta ou do grupo à direita. Teste do cenário "Cursor num alerta".

## 6. Documentação e verificação

- [x] 6.1 README do mod: seção `## Sub-aba Segurança` (tipos, grupos, severidade, resumo, detalhe, `n` com o agente, vínculo, segredos nunca lidos, causas e permissão `security_events`), as teclas na seção Teclado e o agente nas skills; README da raiz (tabela de funcionalidades). `scripts/check-docs.mts` com a seção nova; `node scripts/check-docs.mts` passa.
- [x] 6.2 Manual técnico: o módulo da aba Git ganha a sub-aba Segurança, pela skill `ec-studio:manual-tecnico`.
- [x] 6.3 Suíte completa do mod e `scripts/test-scripts.sh` passam; `openspec validate security-alerts --strict` passa.
- [ ] 6.4 Conferência ao vivo (pela pessoa) com `claude --plugin-dir mods/ec-studio` no repositório de teste, que tem um segredo de teste já revogado: a sub-aba mostra os três tipos e o resumo bate com o GitHub. Para um grupo de cada tipo (Dependabot, code scanning e secret scanning), o `n` preenche o prompt e, enviado, roda o agente `ec-studio:security` e cria a change com `alerts` no INTENT.md. Depois, `grep -r` pelo valor do segredo de teste no painel (texto copiado), no prompt e em `openspec/changes/` não acha nada. As changes de teste são apagadas ao fim.

## Workflow follow-up

- Publicar com `scripts/release.sh minor -m "feat(ec-studio): sub-aba Segurança na aba Git"` e arquivar a change.
