---
change: manual-problems-to-issues
created: 2026-12-19
depends_on: []
issues: []
---

# Intent: issues a partir dos problemas do manual técnico

## Pedido original

> quando o manual estiver disponivel e possuir itens que podem ter issues abertas faça a interface de issue exibir um botao que permite ler os problemas identificados no manual e abrir as issues no repo

Respostas da entrevista (2026-12-19):

- Quais problemas: todos, filtráveis, com os críticos e altos primeiro.
- Como criar: uma issue por vez, com o rascunho já preenchido; a pessoa revisa e publica com dois toques.
- Como evitar duplicada: a issue leva o rótulo `manual-tecnico` e uma marca oculta no corpo que identifica o problema; o painel lê as issues com esse rótulo, abertas e fechadas, e mostra o número ao lado do problema.

## Problema

O manual técnico lista os problemas do código por urgência (neste projeto, 170), mas eles ficam só no HTML do manual. Para virar trabalho rastreável no GitHub, a pessoa precisa copiar cada problema à mão para uma issue, e não tem como saber quais já viraram issue.

## Objetivo

Na sub-aba Issues, um botão leva aos problemas do manual, que a pessoa lê e transforma em issues do repositório, uma por vez, sem criar duplicadas.

## Fora de escopo

- Criar issues em lote ou sozinho, sem a pessoa publicar cada uma.
- Fechar, comentar ou atualizar issues quando um problema some do manual (ele é corrigido).
- Mudar o `manual.py`, o formato dos resumos ou as páginas do manual.
- Gravar arquivo novo no projeto para guardar a ligação problema → issue.
- Trazer para a issue o impacto e a correção sugerida, que só existem no HTML da página do módulo.

## Critérios de sucesso

- Com o manual lido e com problemas, a sub-aba Issues mostra um botão (e uma tecla) para os problemas do manual; sem manual ou sem problemas, o botão não aparece.
- A lista mostra todos os problemas, críticos e altos primeiro, com urgência, módulo, texto e evidência, e pode ser filtrada.
- Num problema, a pessoa abre o rascunho da issue já preenchido, pode editá-lo e publica com dois toques; a issue sai com o rótulo `manual-tecnico` e a marca oculta.
- Um problema que já tem issue (aberta ou fechada) mostra o número dela e não oferece criar outra sem confirmação.
- O mesmo texto de problema em dois módulos é tratado como dois problemas distintos.

## Premissas e restrições

- O painel só fala com o GitHub pelo `gh` da pessoa, como a sub-aba Issues faz hoje.
- O rótulo `manual-tecnico` pode não existir no repositório; criá-lo é parte da publicação, sem mudar um rótulo que já exista.
- Os problemas vêm do JSON que o painel já lê (`manual.py painel --json`): texto, evidência, urgência e módulo.
- O botão só aparece quando o manual é do mesmo repositório das issues.
- O `o` na lista (abrir a página do módulo) foi acrescentado para ler o problema por inteiro: o impacto e a correção sugerida só existem na página.
- A página do módulo só abre no GitHub se o manual estiver commitado; o link no corpo é o caminho no repositório.
