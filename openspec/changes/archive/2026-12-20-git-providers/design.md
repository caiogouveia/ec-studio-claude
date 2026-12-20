## Context

Hoje o provedor é só o GitHub:
- `hooks/issues/gh.ts` monta todos os argv do `gh` (issue list/view/create/comment/close, label list/create, repo view) e interpreta a saída JSON; `classifyRepoView` recusa remoto fora do `github.com` (`gh.ts:342`).
- `hooks/issues/state.ts` guarda o estado (átomo de issues, shape `issues-2`), relê a cada 60 s com a sub-aba visível e liga issues a changes pelo `issues` do INTENT.md.
- `pane.tsx`, `problems.tsx` e `draft.tsx` desenham e chamam as funções do `gh.ts`; `hooks/spec/detail.tsx` usa `openInBrowser`.
- O clone (`hooks/git.ts:715-741`) já manda URLs de qualquer host ao `git clone`; só `dono/repo` e URLs do GitHub vão ao `gh`.
- `scripts/release.sh` cria a tag e faz `git push origin main <tag>` (linhas 66-68); não cria página de release em nenhum provedor.
- `$.store` guarda valores entre sessões, por chave; `hooks/tests/state.ts:88-106` já guarda um mapa por raiz de projeto.

Os argv e formatos de saída da tabela de D1 foram conferidos na tarefa 1.1 com os CLIs instalados. Ambiente da conferência, a pedido da pessoa (2026-12-20): o GitLab no gitlab.com (projeto de teste dela); o Gitea e o Forgejo em containers do podman na própria máquina (`localhost:3000` e `localhost:3001`), no lugar do gitea.com e do Codeberg.

## Goals / Non-Goals

**Goals:**
- As operações de issue, rótulo e navegador que o painel faz hoje no GitHub, também no GitLab (nuvem e próprio) e no Gitea/Forgejo, pelo CLI de cada um.
- Detecção do provedor sem perguntar quando possível, e com uma pergunta só quando não for.
- Página de release no provedor pelo `release.sh`.

**Non-Goals:**
- CI (change `provider-ci`), pull/merge requests, issues de vários provedores juntas, API com token.

## Decisions

**D1. Uma interface `Forge` com três implementações, em `hooks/forge/`.**
`forge/types.ts` define `Forge = { kind: 'github' | 'gitlab' | 'gitea'; cli: 'gh' | 'glab' | 'tea'; host: string; repo: string; ... }` e as operações como funções que recebem `($, cwd, ...)` e devolvem os tipos de hoje (`Issue`, `LinkedIssue`, `Created`, `Closed`, `ManualLinks`). `forge/github.ts` é o código atual do `gh.ts`, movido; `forge/gitlab.ts` e `forge/gitea.ts` montam os argv do `glab` e do `tea` e convertem a saída JSON para os mesmos tipos. O `gh.ts` fica com o que não depende do provedor (limites, `neutralize`, `issueAsk`, `splitIssueText`, `inUrgencyOrder`, `isLimitText`) e reexporta, para não mexer em todos os imports de uma vez. Alternativa descartada: `if (kind === …)` espalhado pelas funções atuais: cada operação nova teria de lembrar os três casos.

Tabela de operações, conferida na tarefa 1.1 (2026-12-20) com `glab` 1.140.0 no gitlab.com e `tea` 0.16.0 num Gitea 28.5.0 (`gitea/gitea:latest`) e num Forgejo 11.0.16 em containers. `<P>` é o projeto do GitLab como `<host>/<caminho>`; `<r>` é `<dono>/<repo>` do Gitea; `<L>` é o nome do login do `tea`. O `tea` lê pela `api` porque os comandos de leitura dele perdem dados (`issues list -o json` dá números como texto, os rótulos juntos numa string e nenhum corpo):

| Operação | gh | glab | tea |
|---|---|---|---|
| repositório e issues ativas | `repo view --json nameWithOwner,hasIssuesEnabled,url` | `repo view -R <P> -F json` (`path_with_namespace`, `web_url`, `issues_enabled`) | `api -l <L> -i /repos/<r>` (`full_name`, `html_url`, `has_issues`) |
| listar abertas | `issue list --state open --limit 1001 --json …` | `issue list -R <P> -O json --order created_at --sort desc --per-page 100 --page <n>` | `api -l <L> -i "/repos/<r>/issues?state=open&type=issues&limit=50&page=<n>"` |
| ver uma (com comentários) | `issue view --json …` | `issue view <n> -R <P> -F json --comments` (comentários em `Notes`, os de sistema com `system: true`) | `api -l <L> -i /repos/<r>/issues/<n>` e `…/<n>/comments` |
| comentar | `issue comment --body` | `issue note <n> -R <P> -m <texto>` | `comment --login <L> --repo <r> <n> <texto>` |
| criar | `issue create --title= --body= --label=` | `issue create -R <P> --title <t> --description=<d> --label <a,b> --yes` | `issues create --login <L> --repo <r> --title <t> --description=<d> --labels <a,b>` |
| fechar | `issue close --comment` | `issue note` e depois `issue close <n> -R <P>` | `comment` e depois `issues close --login <L> --repo <r> <n>` |
| rótulos | `label list/create` | `label list -R <P> -F json --per-page 100`; `label create -R <P> --name --color --description` | `api -l <L> -i "/repos/<r>/labels?limit=50&page=<n>"`; `labels create --login <L> --repo <r> --name --color --description` |
| ligações dos problemas do manual | `issue list --label --state all --json number,state,body` | `issue list -R <P> -O json --label manual-tecnico --all --per-page 100 --page <n>` | `api -l <L> -i "/repos/<r>/issues?state=all&type=issues&labels=manual-tecnico&limit=50&page=<n>"` |
| navegador | `issue view --web` | `issue view <n> -R <P> --web` | `open --login <L> --repo <r> <n>` |
| busca anti-duplicata | `issue list --author @me --search` | `issue list -R <P> -O json --author <usuário> --created-after -10m --per-page 50` | `api -l <L> -i "/repos/<r>/issues?state=open&type=issues&created_by=<usuário>&since=<agora-10min>&limit=50"` |
| logins (D2) | (não usado fora do github.com) | `auth status --hostname <host>` (texto em stderr: `Logged in to <host> as <usuário>`) | `login list -o json` (`name`, `url`, `user`) |

**Conferência da 1.1 (o que a tabela não diz).** Saídas reais em `mods/ec-studio/tests/fixtures/forge/{gitlab,gitea,forgejo}-<operação>.json`, gravadas por `record-gitlab.sh` e `record-gitea.sh` na mesma pasta (formato `{ argv, exitCode, stdout, stderr }`, sem dados pessoais: host, usuário e projeto trocados):
- O `tea` 0.16 tem `api` (D0 resolvido). O `tea api` sai com 0 mesmo com resposta 401, 403 ou 404: o painel passa `-i`, que põe o status HTTP na primeira linha do stderr, e trata qualquer status fora de 2xx como falha, com a `message` do JSON. O `glab api` sai com 1 e diz `glab: 404 Not found (HTTP 404)`.
- Ordem (D10): as três listas vêm da mais nova para a mais antiga por criação (o Gitea e o Forgejo por padrão). Teto de página: GitLab 100 (11 páginas para 1001), Gitea e Forgejo 50 (`max_response_items`; 21 páginas). O `limit=100` no Gitea devolve 50 sem avisar, e o painel pagina até ter 1001 ou receber uma página incompleta.
- Marca no corpo (D5): `<!-- ec-studio:manual-problema … -->` volta intacta nos três, e um corpo que começa com `-` também (`--description=<d>`).
- Número da issue criada: o `glab` imprime a URL no stdout, e no gitlab.com ela é `…/-/work_items/<n>` em vez de `…/issues/<n>`: o número sai de `/(issues|work_items)/<n>` no fim. O `tea` imprime um resumo e a URL `…/issues/<n>` na última linha.
- Issues desativadas: a listagem não diz isso (o GitLab devolve `[]`; o Gitea, 403 `no permission to read issues or pulls`; o Forgejo, 404). Só o repositório diz (`issues_enabled: false`, `has_issues: false`), e é ele que o painel lê primeiro.
- Rótulos: o GitLab recusa o repetido (409 `Label already exists`); o Gitea e o Forgejo aceitam e criam um segundo rótulo com o mesmo nome, e o `--labels` liga os dois à issue. Por isso a conferência antes de criar (`ensureLabel`) é obrigatória nos três. Um rótulo inexistente em `tea issues create --labels` é ignorado sem erro.
- Busca anti-duplicata: o `q` do Gitea e do Forgejo depende do indexador, que no Forgejo não achou a issue recém-criada. Por isso a busca usa autor e data, e o painel confere o título (`madeLately`).
- Erros (D9): sem login no `tea`, `Error: no available login`; login com nome errado, `Error: login name '<x>' does not exist`; token revogado, 401 (`invalid username, password or token` no Gitea, `user does not exist [uid: 0, name: ]` no Forgejo); sem login no `glab` para o host, `401 {message: 401 Unauthorized}`; repositório inexistente, 404 nos três. O `glab` escreve o erro em stderr numa caixa (`ERROR` e o texto numa linha recuada): a primeira linha útil é a primeira não vazia que não é `ERROR`.

**D0. Sem comando pronto, a `api` do CLI.** Decidido na entrevista (2026-12-20): uma operação sem comando no CLI usa o subcomando `api` do próprio CLI, que chama a API com o login dele; o painel continua sem token. Só o que nem a `api` alcança fica indisponível. São duas regras em momentos diferentes. No projeto: se a tarefa 1.1 mostrar que o `tea` conferido (a versão atual) não tem `api` e falta a ele algo de issues (listar, ver, comentar, criar, fechar, rótulos, busca), a implementação para e volta à pessoa antes da 2.4, com a lista do que falta. Na execução: numa máquina com um `tea` mais antigo, sem o comando nem a `api`, o painel mostra a operação como indisponível, com o motivo (cenário "Operação sem suporte").

**D2. Detecção pelo host do remoto, e pelos logins dos CLIs.**
`forge/detect.ts`: lê a URL do remoto das issues (`git remote get-url`), extrai o host (HTTPS, SSH `ssh://` e `git@host:`), e decide: `github.com` → GitHub; `gitlab.com` → GitLab; senão consulta os hosts logados (`glab auth status`, que lista os hosts; `tea login list -o json`, que traz as URLs). A resposta guardada pela pessoa para o host vem primeiro, sempre (assim a correção feita com `p` não é desfeita por um login); sem ela, um host com login em só um dos CLIs define o tipo; em nenhum ou nos dois, a pergunta. As consultas aos CLIs rodam uma vez por sessão e por host, fora do desenho, e ficam no estado da sessão.

Normalização do host: minúsculas; sem usuário (`git@`); sem a porta do SSH; com a porta do HTTPS só se não for 443. O login de um CLI casa com o remoto quando o host normalizado é igual; o caminho da URL do login (Gitea em `https://h/git/`) é tirado do caminho do repositório. Um login em outro host não conta.

Como cada CLI é apontado para o host e o login certos: o `gh` recebe `-R <dono>/<repo>` e, fora do `github.com`, não é usado; o `glab` recebe `-R <host>/<caminho>` (URL completa do projeto), que escolhe o host; o `tea` recebe `--login <nome>` do login cujo host casou e `--repo <dono>/<repo>`. Dois logins do `tea` no mesmo host: o painel usa o primeiro que `tea login list` mostra e diz qual no topo da sub-aba. Alternativa descartada: sondar a API pública do host (pedido de rede por conta própria, recusado na entrevista).

**D3. Escolhas guardadas por projeto em `$.store`.**
Uma chave `forge-choices` com `{ [projeto]: { remote?: string; hosts?: { [host]: 'gitlab' | 'gitea' } } }`, no mesmo molde de `hooks/tests/state.ts`. O projeto é a pasta do repositório principal (a pai de `git rev-parse --git-common-dir`), para que as worktrees de um repositório dividam a escolha; um repositório movido de pasta pergunta de novo. O tipo do host fica por projeto, e não global, porque foi o que a entrevista pediu; não há sugestão vinda de outro projeto.

**D4. O estado das issues ganha o provedor, com shape novo.**
`IssuesState` ganha `forge: { kind; host; remote } | undefined` e as falhas novas (`cli-missing` com o nome do CLI, `no-login` com o host, `unknown-host`). O átomo passa a `issues-3`: um estado guardado da versão anterior volta ao vazio e é relido. `failureTitleOf` monta os textos com o CLI e o host.

**D5. Números e marcas iguais nos três.**
O número é o que o provedor mostra (no GitLab, `iid`), e é o que o INTENT.md guarda. A marca `<!-- ec-studio:manual-problema … -->` vai no corpo nos três; o GitLab e o Gitea guardam comentários HTML no Markdown, então a busca das ligações (`listManualIssues`) funciona igual, pelo rótulo `manual-tecnico` e pela marca.

**D6. Limite e erros por provedor.**
`isLimitText` ganha `Retry later` e `429 Too Many Requests` (texto do GitLab e do Gitea); o resto do lote não muda. Os erros mostram `<cli>: <primeira linha>`.

**D7. Release pelo CLI do provedor, sem derrubar o script.**
O release vai ao `origin`, porque é para lá que o script empurra a tag; a escolha de remoto das issues no painel não vale aqui. Depois do push, o `release.sh` acha o host do `origin` e aplica a regra de D2 em Bash (`glab auth status`, `tea login list`); um host que o script não reconhece usa a variável `EC_FORGE=gitlab|gitea`, se definida, e senão vira aviso. A tag anterior é a mesma que o script já acha (`git tag -l "$MOD-v*" --sort=-v:refname`, a segunda da lista depois da nova); sem ela, as notas vêm de todos os commits do mod. As notas são `git log --format='- %s' <anterior>..<nova> -- mods/ec-studio`, passadas como argumento (sem shell interpretando o texto). O script chama `gh release create`, `glab release create` ou `tea releases create`. Release já existente, CLI ausente, host desconhecido ou qualquer falha viram aviso com o comando pronto, e o script sai com 0: a tag já está no remoto, e repetir o release inteiro subiria a versão de novo.

Para as duas detecções (TypeScript e Bash) não divergirem, um arquivo `tests/fixtures/forge/hosts.tsv` lista URLs de remoto e o provedor esperado (incluindo SSH com porta, HTTPS com porta, subcaminho, maiúsculas); os testes do painel e o `test-scripts.sh` leem o mesmo arquivo.

**D8. Nomes dos requisitos mantidos.** "Estados sem acesso ao GitHub", "Limite do GitHub no lote" e "Fonte das issues é o gh do usuário" mantêm o nome, porque o MODIFIED casa pelo nome e o arquivamento precisa achar o requisito; o corpo deles passa a falar do provedor, e os demais requisitos são cobertos por "Equivalência nos provedores". Renomear fica para uma change só de texto, se a pessoa quiser.

**D9. Erros de cada CLI.** A classificação (sem CLI, sem login, sem repositório, issues desativadas, rede) é feita por implementação, a partir de saídas de erro reais gravadas na 1.1. Um certificado não confiável cai em "falha de rede ou de API", com a primeira linha do erro.

**D10. Listas de 1001, das mais recentes.** Cada implementação pede a ordem explicitamente: o `gh` já devolve da mais nova para a mais antiga; o `glab` com `--order created_at --sort desc`; o `tea` com a ordem da API por criação, decrescente (pela `api`, se o comando não aceitar ordem). A 1.1 confere a ordem nos três. O `gh` pede `--limit 1001`. O `glab` pagina de 100 (`--per-page 100 --page n`, até 11 páginas) ou usa `glab api --paginate`; o `tea`, `--limit` e `--page`. A 1.1 confere o teto de cada um; se um CLI cortar abaixo de 1001 sem dizer, o painel pagina até ter 1001 ou acabar.

**D11. A tecla do remoto é `t`.** Na implementação apareceu que o `m` já abre os problemas do manual na sub-aba Issues. A pessoa escolheu `t` ("trocar remoto") para o remoto das issues (2026-12-20), e o `m` segue com o manual. As duas perguntas (tipo do host e remoto) são linhas da própria sub-aba: `j`/`k` andam por elas e `l` ou o clique escolhe, como em qualquer linha do painel.


**Testes (5.1).** Os testes do painel não importam JSON: `tests/fixtures/forge/bundle.py` junta as fixtures em `fixtures.ts` (os `record-*.sh` o rodam no fim, e o `scripts/test-scripts.sh` confere que está em dia e que nenhuma fixture traz o usuário da máquina ou uma pasta pessoal). Em `tests/spec.test.tsx`, um `glab` e um `tea` falsos respondem com essas saídas, os nomes gravados trocados pelos do teste (`acme/app`, `git.empresa.com`). Sem `tea api`, o Gitea não lê nem o repositório: os cenários "Operação sem suporte" e "Sem busca não cria em lote" foram reescritos para o que a pessoa vê de fato (a sub-aba diz que o `tea` não tem `tea api`, não lista issues nem confere duplicatas, e nada é criado); a mensagem de `ensureLabel` para um `tea` sem os dois continua no código, para o caso de a leitura passar a não depender da `api`. A página de release (4.1) é `scripts/forge-release.sh`, que o `release.sh` chama por último; o `--where <url>` dele é conferido contra o mesmo `hosts.tsv`, e ele foi rodado de verdade contra o Gitea do container (criou a release e, na segunda vez, avisou que ela já existia).

## Risks / Trade-offs

- [argv e JSON dos CLIs diferentes do documentado ou entre versões] → tarefa 1.1 confere tudo com os CLIs instalados e grava exemplos de saída reais como fixtures dos testes; os parsers ignoram campos que faltam e tratam saída inválida como falha com a primeira linha.
- [o `tea` tem menos recursos que o `gh` e o `glab`] → o requisito "Equivalência nos provedores" manda mostrar a operação como indisponível, com o motivo; a 1.1 lista o que falta.
- [Forgejo divergir do Gitea] → a 1.1 conferiu contra um Forgejo 11 (o mesmo que o Codeberg roda); se algo divergir, entra como caso do `gitea.ts`, não como provedor novo.
- [GitLab com subgrupos e `iid`] → o nome do repositório é o caminho completo; o número é o `iid`.
- [pedidos a mais por detecção] → no máximo um `glab auth status` e um `tea login list` por host e por sessão.

## Migration Plan

Nada muda para quem usa só o GitHub: a detecção dá `github` para `github.com`, e o caminho do `gh` é o de hoje. O shape `issues-3` só descarta a lista guardada, que é relida na abertura.

## Open Questions

Nenhuma: a 1.1 respondeu as da proposta (comando de rótulo e busca do `tea`, número da issue criada, `tea api`).

## Conferência ao vivo (6.1)

**gitlab.com, 2026-12-20: passou.** Pasta de teste `~/Projects/ec-teste/gitlab-teste` (clone de um projeto privado de teste, com um manual sintético de 3 problemas e as changes `tratar-divisao` e `ligacao-teste`, esta arquivada e ligada a uma issue), sessão com `--plugin-dir` do mod e o `glab` no PATH. Conferido no painel e depois pelo `glab`: o topo `GitLab · <projeto>` e a linha do remoto; ler e abrir no navegador; comentar; criar uma issue; criar a issue de um problema `Alta` (rótulos `manual-tecnico` e `Alta` criados com cor e descrição, marca do problema no fim do corpo) e as dos outros dois em lote; a issue da change arquivada fechada com o comentário `Resolvida pela change OpenSpec \`ligacao-teste\` (arquivada).`; trocar o remoto com `t` para um Gitea e voltar, a escolha mantida entre sessões. Divergência encontrada e corrigida: a sugestão `tea login add --url` usava sempre `https://`; agora usa o esquema do remoto (`http://` num remoto `http://`), no painel e no `scripts/forge-release.sh`, com teste nos dois. GitLab próprio: sem instância, coberto só pelos testes de detecção de host.

**Gitea 28.5.0 e Forgejo 11.0.16 (containers), 2026-12-20: passou.** Pastas `~/Projects/ec-teste/{gitea,forgejo}-teste`, com o mesmo manual e as mesmas changes, sessão com `--plugin-dir` e o ambiente de teste (`env.sh`, para o `tea` achar a configuração dele), conduzida por teclas num `tmux` e conferida pelo `tea api`. Nos dois: topo `Gitea · <repo> em <host> · login <login>`; ler (`e`, o Markdown com título, URL, autor, corpo e comentários); abrir no navegador; comentar com um texto que começa com `-` (chegou com o hífen); criar uma issue; a issue de um problema `Alta` e as dos outros dois em lote, com os rótulos e a marca; um rótulo de mesmo nome que já existia (`Alta`, do Gitea) reaproveitado, sem duplicata; a issue da change arquivada comentada e fechada. Só no Gitea, que tem dois remotos: `p` escolhendo GitLab mostrou `glab: 404 Not Found` e `p trocar o tipo do host`, e `p` de volta a Gitea voltou à lista; `t` para o Forgejo trocou o host e o login (`forgejo-local`), e de volta ao `origin`.

Divergências: (1) `o` no Gitea passou do limite de 10 s de um handler: o `tea open` espera o `xdg-open`, que esperou o Chrome abrir. O `o` (na sub-aba Issues e no Detalhe) passou a disparar o CLI sem esperar por ele, com o aviso de falha quando ele termina. (2) O `tea open` passa ao navegador `http:/host/...` (uma barra só); o Chrome corrige, e é do `tea`, não do painel. (3) Sem o `env.sh`, a sessão não acha o `glab` nem o `tea` do ambiente de teste: esperado, já que eles não estão no PATH da pessoa.
