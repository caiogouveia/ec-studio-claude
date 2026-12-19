---
change: create-github-issue
created: 2026-12-18
depends_on: [port-ec-studio-claude-code]
issues: []
---

# Intent: abrir issues do GitHub pelo ec-studio

## Pedido original

> a change contempla a possibilidade de abertura de Issue pelo ec-studio ?

> sim, proponha a change create-github-issue

A proposta aceita, como respondida na conversa (2026-12-18): uma ação "nova issue" na sub-aba Issues, com campo para título e corpo, publicada com `gh issue create` depois de dois toques, como o comentário; e, a partir de uma change, criar a issue com o objetivo do INTENT.md e gravar o número dela em `issues`.

## Problema

A sub-aba Issues só trabalha com issues que já existem: lista, lê, cria change, comenta, abre no navegador e fecha. Para registrar um bug, uma ideia ou o trabalho de uma change como issue, a pessoa sai do painel para o navegador ou para o `gh`, e depois liga a issue à change editando o INTENT.md à mão.

## Objetivo

Abrir uma issue no repositório do projeto sem sair do painel, solta ou a partir de uma change, já ligada a ela.

## Fora de escopo

- Labels, responsáveis, milestones e projetos na issue nova.
- Templates de issue do repositório (`.github/ISSUE_TEMPLATE`).
- Editar o título ou o corpo de uma issue existente.
- Pedir ao agente que escreva a issue.
- Issues em outro repositório que não o do projeto.

## Critérios de sucesso

- Pela sub-aba Issues, a pessoa escreve título e corpo e cria a issue no repositório do projeto, sem sair do painel.
- Pela change selecionada (Changes ou Detalhe), o campo já vem preenchido a partir do INTENT.md, e a issue criada fica em `issues` no INTENT.md dessa change.
- Nada é publicado sem dois toques, e o rótulo armado diz o que vai ser publicado e onde.
- Título vazio não publica; um texto que falhou ao publicar continua guardado.
- A issue nova aparece na lista da sub-aba Issues logo depois de criada.
- A tecla nova está no mapa (`hooks/tabs.ts`), no README e passa no `check-docs`, sem colidir com as teclas das sub-abas.
- Os testes do mod passam, com casos novos para cada caminho.

## Premissas e restrições

- Depende da change `port-ec-studio-claude-code`, que cria a sub-aba Issues e a capability `github-issues` que esta change estende.
- Usa o mesmo `gh` e o mesmo repositório que a sub-aba Issues já usa; os estados sem `gh`, sem login, fora do GitHub ou com issues desativadas valem também aqui.
- Criar uma issue é uma escrita visível para outras pessoas: o mesmo cuidado de dois toques do comentário.
- O que a pessoa escreve vai para o GitHub como está; o corpo tirado do INTENT.md é editável antes de publicar.
- Não depende da change `git-tab-more-features`: as duas podem andar em paralelo.
