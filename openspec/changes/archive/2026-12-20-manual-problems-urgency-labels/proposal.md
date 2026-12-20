## Why

Desde a 0.6.3, as issues dos problemas do manual saem com o rótulo `manual-tecnico` e com o da urgência do problema, mas a spec `github-issues` só fala do primeiro. Spec e código precisam voltar a dizer a mesma coisa.

## What Changes

- Novo requisito "Rótulo de urgência", que descreve:
  - os quatro rótulos (`Crítica`, `Alta`, `Média`, `Baixa`), com as cores e as descrições;
  - a criação de cada rótulo quando falta, sem alterar um existente, comparando sem caixa e sem diferença de forma Unicode;
  - a falha ao criar um deles, que impede a issue;
  - a conferência de novo depois de uma criação de issue que falhou.
- O requisito "Rótulo manual-tecnico" ganha a cor e a descrição do rótulo, a ordem (primeiro `manual-tecnico`, depois o da urgência), a conferência uma vez por sessão e a reconferência dos dois rótulos depois de uma falha, e o cenário "Ordem dos rótulos"; o cenário "Rótulo com outra caixa" passa a falar só do `manual-tecnico`. O resto do texto é o da spec principal, palavra por palavra.
- "Publicar a issue de um problema" e "Criação do lote" trocam "o rótulo `manual-tecnico`" pelos dois rótulos, e seus cenários afirmam os dois.
- Os cenários que ainda não têm teste ganham um. Nenhum comportamento do painel muda.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `github-issues`: as issues dos problemas do manual levam também o rótulo da urgência.

## Impact

- `openspec/specs/github-issues/spec.md`, quando a change for arquivada.
- `mods/ec-studio/tests/spec.test.tsx`: testes dos cenários ainda sem cobertura.
- Código do painel: nenhuma mudança prevista.
