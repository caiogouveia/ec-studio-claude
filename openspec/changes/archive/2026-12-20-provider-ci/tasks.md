## 1. Conferência dos CLIs

- [x] 1.1 Ambiente (pela pessoa; pressupõe a `git-providers` aplicada e os repositórios de teste dela já criados): os repositórios de teste da `git-providers` em github.com, gitlab.com, gitea.com e Codeberg, cada um com CI: um workflow com falha proposital, um com `workflow_dispatch` e inputs `choice` e `string`, um que gera artefato e usa cache. Com os CLIs logados, rodar cada linha da tabela de D1 (comando ou `api`) e gravar a saída real, sem dados pessoais, em `mods/ec-studio/tests/fixtures/forge/<cli>-ci-<operação>.json` (ou `.txt` para logs), mais as saídas de erro (sem login, sem CI). Vale para as três colunas (`gh`, `glab` e `tea`). Pronto quando a tabela de D1 não tem `?` em nenhuma coluna e cada célula diz o comando, a `api` ou `unsupported` com o motivo; isso fica no `design.md` antes da 2.2.

## 2. Operações de CI

- [x] 2.1 `hooks/forge/types.ts`: as operações e tipos de D1 (`Run`, `Job`, `Workflow`, `Artifact`, `CacheEntry`, `unsupported`).
- [x] 2.2 `hooks/forge/github.ts`, `gitlab.ts`, `gitea.ts`: as operações de D1 com parsers das fixtures.
- [x] 2.3 `hooks/ci/ask.ts`: `ciAsk` de D5 (marca, neutralização com a expressão de D5, 8000 caracteres finais, sem ANSI).
- [x] 2.4 `hooks/ci/inputs.ts`: leitura do bloco de inputs de D3b, com a queda para campos livres e o motivo.
- [x] 2.5 Commit lido (D2b) em `hooks/ci/state.ts`.

## 3. Sub-abas e estado

- [x] 3.1 `types/index.d.ts`: `GitSubTab`, o átomo `ci` (`ci-1`) e o campo da sub-aba da aba Git na vista.
- [x] 3.2 `hooks/tabs.ts`: `GIT_SUBTABS`, `[` / `]` na aba Git, rodapé de `]` atualizado, e o contexto de teclas da sub-aba CI de D2; `hooks/pane/git.tsx`: rótulos Status e CI, o resumo do cabeçalho e a primeira leitura ao abrir a aba Git.
- [x] 3.3 `hooks/ci/state.ts`: leituras, flag contra leitura dupla, acompanhamento (até 5 runs, 6 h, solto após 3 erros seguidos ou se o run sumir, toasts), e o tique de D4 em `register.tsx`.

## 4. Sub-aba CI

- [x] 4.1 `hooks/ci/pane.tsx`: lista dos runs na ordem do requisito, estados vazios e de erro, detalhe com jobs, log com rolagem e a linha `últimas 200 de N linhas`.
- [x] 4.2 Ações: rodar de novo (`a` e `s`, com a pipeline nova do GitLab), cancelar, disparar com os campos de D3b e a validação de `choice` e `boolean`, ligar/desligar, cache (só "todas" no GitLab), todas pela confirmação central; histórico; artefatos com a regra de D6; indisponíveis com o motivo.
- [x] 4.3 Tecla de mandar o log ao agente, só preenchendo o prompt.
- [x] 4.4 Teclas de D2 no rodapé e na ajuda; `scripts/check-docs.mts` com o contexto novo; README (aba Git: sub-abas, CI, equivalência no GitLab e no Gitea, onde ficam os artefatos).

## 5. Testes

- [x] 5.1 Em `mods/ec-studio/tests/`, um teste com o nome de cada cenário de `specs/ci-runs/spec.md` e de `specs/git-workflow/spec.md`. Respostas dos CLIs das fixtures reais da 1.1; o que não dá para gravar (log de 5000 linhas, prazo estourado, nome de artefato com `..`, login perdido, limite de 5) usa fixtures montadas a partir do formato real, com prefixo `sintetico-`. Tempo pelo `mock.clock`; "nenhuma consulta" pela contagem de argv do CLI falso; "nada é enviado" pelo prompt preenchido sem envio; arquivos pelos `fs.write` registrados no mundo de teste.
- [x] 5.2 Em `mods/ec-studio`: `claude plugin test .` passa; `claude plugin validate .` só com os avisos de antes. Na raiz: `bash scripts/test-scripts.sh` e `node scripts/check-docs.mts`.

## 6. Conferência ao vivo

- [x] 6.1 Com a pessoa, no Claude Code, nos repositórios de teste da 1.1: ver a falha, abrir o log e mandá-lo ao agente; rodar de novo só os que falharam e esperar o toast com o painel em outra aba; disparar com input; baixar um artefato e conferir a pasta em `~/Downloads/ci-artifacts/`; desligar e religar um workflow; apagar uma entrada de cache. Pronto quando cada item passou no GitHub, no GitLab e no Gitea/Forgejo, ou mostrou o "indisponível" previsto na tabela de D1. Anotar no `design.md` o que divergiu.
