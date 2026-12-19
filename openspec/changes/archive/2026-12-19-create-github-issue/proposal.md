# Proposal

## Why

A sub-aba Issues trabalha só com issues que já existem. Registrar um bug, uma ideia ou o trabalho de uma change como issue obriga a sair do painel, e ligar a issue à change exige editar o INTENT.md à mão.

## What Changes

- **Nova issue na sub-aba Issues:** a tecla `a` (e um botão `nova issue` no topo da lista) abre um campo de várias linhas: a primeira linha é o título, o resto é o corpo. Enter guarda o texto e arma `publicar issue "<título>"? a de novo`; só o `a` seguinte, em CODE, publica com `gh issue create` no repositório da sub-aba. Depois, a lista é relida e o cursor vai para a issue nova.
- **Nova issue a partir de uma change:** nas sub-abas Changes e Detalhe, `a` na change selecionada abre o mesmo campo, preenchido a partir do INTENT.md (título do intent na primeira linha; objetivo, problema e critérios de sucesso no corpo, com o nome da change). A publicação segue os mesmos dois toques. Criada a issue, o número dela entra em `issues` no frontmatter do INTENT.md da change.
- Falhas (sem `gh`, sem login, issues desativadas, erro da API) mostram a primeira linha da mensagem e guardam o texto. Título vazio não publica.
- O mapa de teclas, o README e o `check-docs` ganham o `a` nas sub-abas Issues, Changes e Detalhe.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `github-issues` (criada pela change `port-ec-studio-claude-code`): requisitos novos para criar uma issue solta e a partir de uma change, e para gravar o número no INTENT.md. Muda o requisito "Teclas da sub-aba Issues", que ganha o `a`.

## Impact

- `mods/ec-studio/hooks/issues/gh.ts`: `createIssue` (`gh issue create`) e a leitura do número criado.
- `mods/ec-studio/hooks/issues/pane.tsx`: o campo, a tecla e o botão na sub-aba Issues.
- `mods/ec-studio/hooks/spec/tab.tsx` e `spec/changes.tsx`: o `a` na change selecionada.
- `mods/ec-studio/hooks/spec/parse.ts`: montar o texto a partir do INTENT.md e acrescentar um número a `issues` no frontmatter, preservando o resto do arquivo.
- `mods/ec-studio/types/index.d.ts` e `repo.ts`: o rascunho da issue no estado da vista.
- `mods/ec-studio/hooks/tabs.ts`, `mods/ec-studio/README.md`.
- Testes em `mods/ec-studio/tests/spec.test.tsx`.
