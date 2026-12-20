## Why

O painel só fala com o GitHub: a sub-aba Issues, as issues dos problemas do manual, o vínculo change ↔ issue e o fechar ao arquivar passam pelo `gh` e recusam qualquer remoto fora do `github.com` (`hooks/issues/gh.ts:342`). Quem hospeda no GitLab (nuvem ou próprio), no Gitea ou no Forgejo fica sem tudo isso. O `release.sh` publica a tag em qualquer provedor, mas a página de release é feita à mão.

## What Changes

- Uma camada de provedor em `hooks/forge/`: o painel descobre o provedor do repositório (GitHub, GitLab ou Gitea/Forgejo) e fala com ele pelo CLI dele (`gh`, `glab`, `tea`), com o login que a pessoa já tem. As funções de hoje do `gh.ts` passam a ser a implementação do GitHub, com as mesmas operações nos outros dois.
- Detecção do provedor pelo host do remoto: `github.com` e `gitlab.com` direto; um host próprio pelos logins do `glab` e do `tea`; um host desconhecido pergunta o tipo uma vez, e a escolha fica guardada por projeto.
- Escolha do remoto das issues quando há mais de um provedor entre os remotos, guardada por projeto; o padrão é o `origin`.
- Os estados de erro da sub-aba passam a nomear o CLI do provedor (`glab não instalado`, `tea sem login em git.empresa.com`).
- Rótulos de urgência e `manual-tecnico`, criação em lote com espera por limite, busca anti-duplicada e fechar com comentário funcionam nos três provedores.
- `scripts/release.sh` cria a página de release no provedor do `origin` depois do push, com as notas dos commits desde a tag anterior; sem o CLI, avisa e segue.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `github-issues`: o provedor do repositório deixa de ser só o GitHub. Muda o repositório das issues, a fonte (CLI do provedor), os estados sem acesso e o limite no lote; entram a detecção do provedor, a escolha do remoto e do tipo de um host próprio, e uma regra de equivalência para os demais requisitos.
- `studio-distribution`: a publicação cria a página de release no provedor.

## Impact

- Código novo: `mods/ec-studio/hooks/forge/` (tipo comum, detecção, implementações `github.ts`, `gitlab.ts`, `gitea.ts`).
- Código mudado: `hooks/issues/gh.ts` (vira a implementação do GitHub e o ponto de entrada comum), `hooks/issues/state.ts`, `pane.tsx`, `problems.tsx`, `draft.tsx`, `hooks/spec/detail.tsx` (abre no navegador pelo provedor), `types/index.d.ts` (estado do provedor; shape novo do átomo de issues).
- `scripts/release.sh` e `scripts/test-scripts.sh`.
- Testes em `mods/ec-studio/tests/` com respostas simuladas do `glab` e do `tea`.
- README (requisitos da sub-aba Issues e do release) e manual técnico (módulos 06 e 10, na próxima atualização).
- Dependência nova, opcional: `glab` e `tea` instalados e logados pela pessoa, só para os repositórios desses provedores.
