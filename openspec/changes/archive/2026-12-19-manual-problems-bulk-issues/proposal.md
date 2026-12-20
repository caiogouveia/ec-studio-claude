## Why

A criação em lote das issues dos problemas do manual (tecla `i` e botão) está no código desde a 0.6.2, mas a spec `github-issues` só descreve a criação uma por vez, e a change que a introduziu deixou o lote fora de escopo. Spec e código precisam voltar a dizer a mesma coisa.

## What Changes

- A spec `github-issues` passa a descrever a criação em lote, como a 0.6.2 a faz:
  - o botão sob o título da lista e a tecla `i`;
  - o que entra no lote (os problemas visíveis sem issue);
  - os dois toques com a contagem, na janela de 5 segundos;
  - a releitura das ligações antes de criar;
  - o progresso na lista;
  - a parada no primeiro erro;
  - o botão e a tecla escondidos quando as ligações não foram conferidas e durante um lote.
- O requisito "Teclas da lista de problemas do manual" ganha o `i` e o cenário "i na ajuda". O resto do texto é o da spec principal, palavra por palavra.
- Os cenários que ainda não têm teste ganham um em `tests/spec.test.tsx`. Nenhum comportamento do painel muda.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `github-issues`: a lista de problemas do manual ganha a criação em lote e a tecla `i`.

## Impact

- `openspec/specs/github-issues/spec.md`, quando a change for arquivada.
- `mods/ec-studio/tests/spec.test.tsx`: testes dos cenários ainda sem cobertura.
- Código do painel: nenhuma mudança prevista. Se um teste novo achar diferença entre a spec e o código, a diferença vai para outra change (INTENT, fora de escopo).
