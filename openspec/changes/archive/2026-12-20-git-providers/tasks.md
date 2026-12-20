## 1. Conferência dos CLIs

- [x] 1.1 Ambiente: `glab` e `tea` instalados; um projeto de teste em gitlab.com (GitLab), e o Gitea e o Forgejo em containers do podman na máquina (mudança pedida pela pessoa em 2026-12-20, no lugar de gitea.com e codeberg.org); GitLab próprio só se a pessoa tiver um. Com o `glab` e o `tea` logados neles, rodar cada linha da tabela de D1 e gravar a saída real, sem dados pessoais, em `mods/ec-studio/tests/fixtures/forge/<cli>-<operação>.json`, mais as saídas de erro de D9 (sem login, repositório inexistente, issues desativadas). Conferir também a ordem das listas (D10), que a marca `<!-- ec-studio:manual-problema … -->` sobrevive no corpo da issue em cada provedor, o teto de página de D10 e se o `tea` tem `api`. Pronto quando a tabela de D1 no `design.md` não tem nada "a conferir" e cada célula diz o comando ou `api` usado; se faltar algo de issues ao `tea` sem `api`, parar e voltar à pessoa (D0).

## 2. Camada de provedor

- [x] 2.1 `hooks/forge/types.ts`: o tipo `Forge`, os tipos de falha novos e a assinatura das operações de D1.
- [x] 2.2 `hooks/forge/github.ts`: mover as funções de `hooks/issues/gh.ts` que chamam o `gh`; `gh.ts` fica com o que não depende do provedor e reexporta o resto. Os testes de hoje passam sem mudança.
- [x] 2.3 `hooks/forge/gitlab.ts`: as operações de D1 pelo `glab`, com parsers para os tipos comuns (número = `iid`, repositório = caminho completo).
- [x] 2.4 `hooks/forge/gitea.ts`: as operações de D1 pelo `tea`; o que a 1.1 mostrou faltar devolve "indisponível" com o motivo.
- [x] 2.5 `hooks/forge/detect.ts`: host da URL (HTTPS, `ssh://`, `git@host:`) com a normalização de D2, regra de D2, consulta aos logins com cache na sessão, apontar cada CLI para o host e o login certos (D2), e as escolhas de D3 em `$.store` (`forge-choices`). `tests/fixtures/forge/hosts.tsv` com os casos de D7.
- [x] 2.6 `isLimitText` com os textos de D6.

## 3. Sub-aba Issues

- [x] 3.1 `types/index.d.ts` e `hooks/issues/state.ts`: `forge` e as falhas novas no estado; átomo `issues-3`; a leitura usa o provedor detectado.
- [x] 3.2 `hooks/issues/pane.tsx`: topo com `Provedor · repositório`; a pergunta do tipo do host como lista de duas linhas (`j`/`k`, `l`, clique); `p` reabre a pergunta; `t` lista os remotos para escolher, quando há mais de um remoto (requisito "Remoto das issues"); os textos de falha de D4 e D9. `p` e `t` entram em `hooks/tabs.ts`, no contexto da sub-aba Issues, sem conflito com as teclas dela (`a c e f i l m n o x`; o `m` já abre os problemas do manual, D11).
- [x] 3.3 `problems.tsx`, `draft.tsx` e `hooks/spec/detail.tsx`: chamar as operações pelo provedor do estado, sem citar `gh` nos textos quando o provedor for outro.
- [x] 3.4 README, seção da sub-aba Issues: provedores atendidos, CLIs, como o host próprio é reconhecido e como escolher o remoto; `node scripts/check-docs.mts` passa com as teclas novas.

## 4. Release

- [x] 4.1 `scripts/release.sh`: o passo de D7 depois do push, com aviso e saída 0 em qualquer falha do passo.
- [x] 4.2 `scripts/test-scripts.sh`: com `gh`, `glab` e `tea` falsos no PATH (scripts que gravam o argv), conferir para um `origin` de cada provedor o argv exato (tag, título `ec-studio v<versão>`, notas `- <assunto>` dos commits do mod desde a tag anterior); a primeira release sem tag anterior; `EC_FORGE` num host desconhecido; e os avisos com saída 0 sem o CLI, com release já existente e com host desconhecido. A detecção do script lê `tests/fixtures/forge/hosts.tsv` e acerta todos os casos. Sem rede e sem push de verdade.

## 5. Testes do painel

- [x] 5.1 Em `mods/ec-studio/tests/`, um teste com o nome de cada cenário novo ou modificado de `specs/github-issues/spec.md`. As respostas dos CLIs vêm das fixtures reais da 1.1; os casos que não dá para gravar (mais de 1000 issues, limite do provedor, comando ou `api` ausente, remoto removido) usam fixtures montadas a partir do formato real, com o prefixo `sintetico-` no nome do arquivo. A espera do lote usa o relógio simulado dos testes (`mock.clock`). Os testes de hoje do GitHub continuam passando, exceto os que leem o shape `issues-2`, que passam a `issues-3`.
- [x] 5.2 Em `mods/ec-studio`: `claude plugin test .` passa; `claude plugin validate .` só com os avisos de antes (ícone ausente e 4 de tipo em `tests/git-more.test.tsx`). Na raiz: `bash scripts/test-scripts.sh` e `node scripts/check-docs.mts`.

## 6. Conferência ao vivo

- [x] 6.1 Com a pessoa, no Claude Code, nos repositórios de teste da 1.1 (gitlab.com, e o Gitea e o Forgejo dos containers; GitLab próprio só se houver): listar, abrir, comentar, criar e fechar uma issue; criar as issues de dois problemas do manual; ligar e fechar a issue de uma change arquivada; trocar o remoto e o tipo do host. Pronto quando cada item passou nos três; o GitLab próprio, sem instância disponível, fica coberto pelos testes de detecção de host e anotado como não conferido ao vivo. Anotar no `design.md` o que divergiu.
