## Why

O CI é a última etapa de toda mudança, e hoje fica fora do painel: para ver se a branch passou, ler o log de uma falha ou rodar de novo, a pessoa sai do Claude Code. O log da falha, que o agente precisa para corrigir, tem de ser copiado à mão. Com a `git-providers`, o painel já sabe o provedor do repositório e fala com o CLI dele; esta change usa isso para o CI.

## What Changes

- A aba Git ganha sub-abas, `[` / `]`: **Status** (o conteúdo de hoje) e **CI**.
- A sub-aba CI lista os runs do último commit da branch atual, um por workflow (pipeline no GitLab), com estado, duração e quem disparou; o cabeçalho da aba Git mostra o resumo (`CI ✓ 3`, `CI ✗ 1/3`, `CI ⟳`).
- Detalhe de um run: os jobs com o estado de cada; o log do job que falhou (as últimas linhas); uma tecla manda esse log ao agente, preenchendo o prompt sem enviar, como texto de terceiros.
- Ações: rodar de novo (tudo ou só o que falhou), cancelar, disparar um workflow manual com inputs, listar e baixar artefatos, histórico dos últimos runs de cada workflow, ligar e desligar um workflow, listar e apagar o cache. As que mudam o CI pedem dois toques.
- Acompanhamento ao vivo: um run em andamento visto na sub-aba, ou disparado por ela, é relido até terminar; ao terminar, um toast diz o resultado, mesmo com o painel em outra aba.
- Equivalência: GitHub pelo `gh` (`run`, `workflow`, `cache`), GitLab pelo `glab` (`ci`, `job`), Gitea/Forgejo pelo `tea`; o que o CLI não oferece aparece como indisponível, com o motivo.

## Capabilities

### New Capabilities

- `ci-runs`: a sub-aba CI da aba Git, o resumo no cabeçalho, o detalhe e o log, as ações sobre runs, workflows, artefatos e cache, o acompanhamento ao vivo e a equivalência entre provedores.

### Modified Capabilities

- `git-workflow`: a aba Git passa a ter sub-abas (Status e CI).

## Impact

- Código novo: `mods/ec-studio/hooks/ci/` (estado, leitura e ações, desenho), e as operações de CI em `hooks/forge/github.ts`, `gitlab.ts` e `gitea.ts` da `git-providers`.
- Código mudado: `hooks/pane/git.tsx` (sub-abas e cabeçalho), `hooks/tabs.ts` (sub-abas da aba Git, teclas), `hooks/register.tsx` (relógio do acompanhamento), `types/index.d.ts` (átomo `ci`, sub-aba da aba Git).
- Testes novos em `mods/ec-studio/tests/`, com fixtures de saída real dos três CLIs.
- README (aba Git), `scripts/check-docs.mts` (teclas novas) e manual técnico (módulo 03 e um módulo novo ou o 03 ampliado).
