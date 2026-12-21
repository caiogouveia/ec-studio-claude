## Context

- A `git-providers` cria `hooks/forge/` com `Forge` (provedor, host, repositório, CLI), a detecção e as implementações `github.ts`, `gitlab.ts`, `gitea.ts`. Esta change acrescenta a elas as operações de CI.
- A aba Git (`hooks/pane/git.tsx`) não tem sub-abas; as abas Specs, Projeto e Testes têm, com `[` / `]` em `hooks/tabs.ts:33-78` (modelo copiado três vezes, problema 17 do módulo 01 do manual).
- O padrão de pedido ao agente com texto de terceiros já existe: `neutralize` e `issueAsk` em `hooks/issues/gh.ts:225-241` (marca `<issue-data>`, limite de 8000 caracteres).
- A confirmação de dois toques é central (`hooks/confirm.ts`).
- Os relógios de releitura ficam em `hooks/register.tsx` (`REFRESH_MS`, `ISSUES_REFRESH_MS`).

## Goals / Non-Goals

**Goals:** ver, acompanhar e agir sobre o CI do provedor sem sair do painel, nos três provedores, no limite de cada CLI.

**Non-Goals:** secrets e variables, editar workflows, PRs, runners.

## Decisions

**D0. Contrato com a `git-providers`.** Esta change usa de `hooks/forge/`: `Forge` (provedor, host, repositório, CLI e como apontá-lo para o host e o login), a classificação de falhas (sem CLI, sem login, sem repositório) e o retorno `{ kind: 'unsupported'; why }`. Se a `git-providers` mudar essas formas ao ser aplicada, a 1.1 desta change começa ajustando D1. Onde o CLI não tem comando, vale a `api` do próprio CLI (D0 da `git-providers`).

**D1. Operações de CI na interface `Forge`.** Cada implementação ganha `listRuns(sha)`, `runDetail(id)`, `jobLog(id, job)`, `rerun(id, onlyFailed)`, `cancel(id)`, `workflows()`, `dispatch(workflow, ref, inputs)`, `history(workflow)`, `artifacts(id)`, `download(id, name, dest)`, `setWorkflow(id, on)`, `caches()`, `deleteCache(key | all)`, e cada uma pode devolver `{ kind: 'unsupported'; why }`. Tabela conferida na tarefa 1.1, contra github.com (`gh` 2.x), gitlab.com (`glab` 1.140) e contêineres locais de Gitea 28.5 e Forgejo 11.0 (`tea` 0.16, sempre `tea api -l <login> -i …`, rodado dentro do clone, porque o `tea` lê o repositório da pasta). `R` é o repositório; `P`, o projeto do GitLab codificado (`dono%2Fprojeto`); `A`, `repos/{o}/{r}/actions`.

| Operação | gh (GitHub) | glab (GitLab) | tea (Gitea) | tea (Forgejo) |
|---|---|---|---|---|
| runs do commit | `api repos/R/actions/runs?head_sha=<sha>&per_page=100` (o `run list` não traz quem disparou) | `ci list -R R --sha <sha> -F json -P 100`, mais `ci get -p <id>` da mais nova (a lista não traz autor nem início) | `A/runs?head_sha=<sha>&limit=50`; o `name` vem nulo e o nome sai de `A/workflows` | `A/tasks?limit=50` (cada task é um job), filtrado pelo sha |
| sem CI configurado | `workflow list --all --json …` vazio (imprime nada, não `[]`) | sem pipelines no commit e sem o arquivo de CI (`api projects/P` → `ci_config_path`; `api projects/P/repository/files/<caminho>?ref=<padrão>` → 404) | `A/workflows` vazio | nenhum arquivo em `.forgejo/workflows`, `.gitea/workflows` ou `.github/workflows` no `@{upstream}` (`git ls-tree`) |
| detalhe | `run view <id> -R R --json …,jobs` | `ci get -R R -p <id> -F json` (traz os jobs) | `A/runs/<id>` e `A/runs/<id>/jobs` | as tasks do mesmo `run_number` |
| log do job | `run view --job <id> -R R --log` (colunas job, passo, hora; recusa job rodando) | `api projects/P/jobs/<id>/trace` (hora, `00O`, marcas `section_start/end`) | `A/jobs/<id>/logs` (404 "job not started" rodando) | indisponível (a API não entrega o log) |
| rodar só os que falharam | `run rerun <id> --failed` (mesmo run, nova tentativa) | `api -X POST projects/P/pipelines/<id>/retry` (mesma pipeline) | `POST A/runs/<id>/rerun-failed-jobs` (mesmo id, `run_attempt` sobe) | indisponível |
| rodar tudo de novo | `run rerun <id>` | `ci run -R R -b <ref>`: pipeline nova, só se a branch ainda está no commit (`api projects/P/repository/branches/<ref>`) | `POST A/runs/<id>/rerun` | indisponível |
| cancelar | `run cancel <id>` | `ci cancel pipeline <id> -R R` | `POST A/runs/<id>/cancel` (409 se já terminou) | indisponível |
| workflows | `workflow list --all --json id,name,path,state` | não existe: a pipeline é uma só | `A/workflows` (`id` é o arquivo; `active` / `disabled_manually`) | os arquivos do `@{upstream}` (como acima) |
| disparar | `workflow run <id> -R R --ref <ref> -f k=v` (imprime a URL do run; valida `choice` com 422) | `api -X POST projects/P/pipeline -f ref=<ref> -F variables=<JSON>` (devolve a pipeline; o `ci run --variables` corta o valor nas vírgulas) | `POST A/workflows/<arquivo>/dispatches` com `{ref, inputs}` (204, sem o id do run; não valida `choice`) | o mesmo, com `return_run_info: true` (devolve o id) |
| histórico | `run list -R R -w <id> -L 20 --json …` | `ci list -R R -F json -P 20` | `A/workflows/<arquivo>/runs?limit=20` | as tasks do workflow |
| artefatos | `api repos/R/actions/runs/<id>/artifacts`; `run download <id> -n <nome> -D <pasta>` (extraído) | os jobs do `ci get` com `artifacts_file`; `api projects/P/jobs/<job>/artifacts` gravado em `<pasta>/<job>.zip` | `A/runs/<id>/artifacts`; `-o <pasta>/<nome>.zip` de `A/artifacts/<id>/zip` | indisponível |
| ligar/desligar | `workflow enable/disable <id>` | indisponível (não existe) | `PUT A/workflows/<arquivo>/enable` ou `disable` | indisponível |
| cache | `cache list --json …`, `cache delete <id>` / `--all` | só todas: `api graphql` com `runnerCacheClear(input: {projectId})` | indisponível (404) | indisponível |
| sem login | "To get started with GitHub CLI, please run: gh auth login" | `glab` sem token | "Error: login name '…' does not exist" | o mesmo |

Divergências que a implementação trata: no Gitea o disparo não devolve o run, que passa a ser acompanhado quando aparece no histórico do workflow (até 5 minutos); datas `0001-01-01` e `1970-01-01` querem dizer "ainda não"; no Forgejo só existem a lista de tasks e o disparo, e o resto aparece como indisponível na tecla; o artefato do Gitea e do GitLab chega como o `.zip` da API, e o do GitHub, extraído. No GitLab, o `retry` é aceito com a pipeline ainda rodando (não há proteção), e um projeto novo não deixa ninguém definir variáveis de pipeline (`ci_pipeline_variables_minimum_override_role` = `no_one_allowed`): o disparo com variáveis volta "Insufficient permissions to set pipeline variables", que o painel mostra. No gitlab.com, uma conta sem verificação de identidade não roda jobs nos runners compartilhados ("Identity verification is required in order to run CI jobs"); a conferência rodou num runner de projeto local, com executor shell. O Forgejo 11 rejeita `actions/upload-artifact@v4` (GHESNotSupportedError): o workflow de teste dele usa a v3.

Conferência ao vivo (tarefa 6.1, 2026-12-20), no GitHub, no GitLab, no Gitea e no Forgejo: cada item passou ou mostrou o indisponível previsto nesta tabela; nada divergiu.

**D2. Sub-abas na aba Git com o mesmo modelo das outras.** `GitSubTab = 'status' | 'ci'` em `types/index.d.ts`, `GIT_SUBTABS` em `tabs.ts`, `[` / `]` e clique como nas outras. A tecla `]` do rodapé passa a citar a aba Git. O conteúdo de Status não muda.

Teclas da sub-aba CI (contexto próprio em `tabs.ts`, separado do de Status): `l` abre, `h` volta, `v` log, `y` manda o log ao agente, `o` navegador, `a` rodar tudo de novo, `s` só os que falharam, `x` cancelar, `d` disparar, `t` histórico, `b` artefatos, `w` ligar/desligar workflow, `c` cache, `r` atualiza. O `check-docs.mts` confere esse contexto contra o README.

**D2b. Commit lido.** `git rev-parse HEAD`, `git rev-parse @{upstream}` e, se o `HEAD` não está no upstream (`git merge-base --is-ancestor`), `git merge-base HEAD @{upstream}`. É uma função de `hooks/ci/state.ts` sobre a função `git()` (com `--literal-pathspecs`, change `git-literal-pathspecs`), não da `Forge`.

**D3. Estado em átomo próprio, `ci` (shape `ci-1`).** Guarda o provedor, o sha lido, os runs, o detalhe aberto, o log aberto, as listas (histórico, workflows, artefatos, cache), o erro e os runs acompanhados (`watched: { id, workflow, since }[]`). O resumo do cabeçalho deriva dos runs, sem consulta.

**D3b. Inputs do disparo pelo YAML.** O mod não tem biblioteca de YAML. `hooks/ci/inputs.ts` lê só o bloco `on.workflow_dispatch.inputs` por indentação (nome, `description`, `type`, `default`, `options`, `required`), aceitando o subconjunto que o GitHub documenta para esse bloco; qualquer construção fora dele (âncoras, fluxo `{}`, multilinha) faz o painel cair nos campos livres, com o motivo. O caminho do arquivo é o que o provedor devolve na lista de workflows (no Gitea, `.gitea/workflows/` ou `.github/workflows/`, sem adivinhar), e o arquivo é lido em `@{upstream}`, a versão que o provedor usa; diferindo do local, o painel avisa. Os valores vão como `-f nome=valor` ao `gh`, ou no corpo JSON da `api`, sempre como argumentos.

**D4. Relógios.** Um tique de 30 s em `register.tsx` relê a lista se a sub-aba está visível e algo roda, e a cada 120 s se nada roda; o mesmo tique relê cada run acompanhado, mesmo com o painel escondido, e solta os que terminaram (toast) ou passaram de 6 horas. Fora da sub-aba CI, o tique só relê os runs acompanhados, um `run view <id>` (ou equivalente) por run; ao terminar um run do commit lido, uma leitura da lista do commit atualiza o resumo. Uma flag impede duas leituras ao mesmo tempo, como nas issues. Os testes usam o relógio simulado (`mock.clock`, já usado em `tests/spec.test.tsx`) e contam os argv do CLI falso para afirmar "nenhuma consulta".

**D5. Log ao agente como texto de terceiros.** `ciAsk` no molde de `issueAsk`: marca `<ci-log>`; neutraliza toda marca `ci-log` com a expressão `<\s*/?\s*ci-log[^>]*>` sem diferenciar maiúsculas; leva as linhas mostradas, cortadas pelo começo em 8000 caracteres, e diz quantas; tira os códigos ANSI. Só preenche o prompt. O log não é filtrado por segredos: o provedor já mascara os seus, e o painel o mostra como está (requisito "Log de um job").

**D6. Artefatos fora do repositório.** Decidido na entrevista: `~/Downloads/ci-artifacts/<host>/<repositório>/<run>/<artefato>/`, com `HOME` do ambiente do processo; o host separa repositórios de mesmo nome em provedores diferentes. Cada parte vira um nome de pasta só (fora de `[A-Za-z0-9._-]` vira `_`, inclusive `/`), um nome feito só de pontos é recusado (`..foo` é um nome comum e passa), o caminho final conferido como filho da pasta do run; download em `<final>.parcial` e renomeado ao terminar; `.parcial` antiga apagada antes. Acima de 500 MB, dois toques. Nada é escrito dentro do repositório, então não há `.gitignore` a mexer.

**D7. Ações com dois toques pela confirmação central.** Rodar de novo, cancelar, disparar, ligar/desligar e apagar cache.

## Risks / Trade-offs

- [O `tea` lê pouco ou nada de Actions] → tudo `unsupported` com motivo; a sub-aba continua útil no GitHub e no GitLab.
- [Logs grandes] → o log é lido inteiro, com prazo de 60 s (assim o N de `últimas 200 de N` é exato); estourado o prazo, o painel diz isso e oferece o navegador.
- [Consultas de acompanhamento com o painel escondido] → no máximo 5 runs, a cada 30 s, até 6 h; terminam com a sessão.
- [Termos diferentes entre provedores] → a sub-aba usa "run" e "workflow" nos três, e o README explica o equivalente no GitLab.

## Migration Plan

Nada a migrar: o átomo `ci` é novo, e a aba Git abre em Status como antes. Depende de a `git-providers` estar aplicada.

## Open Questions

Nenhuma: a tabela de D1 foi conferida na tarefa 1.1.
