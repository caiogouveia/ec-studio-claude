## Why

O lote de issues dos problemas do manual (`i` duas vezes) cria uma issue atrás da outra, sem pausa. No `ec-studio-claude`, depois de 81 issues em 114 segundos o GitHub parou de responder, o `gh issue create` esgotou os 60 segundos e o lote parou com 71 problemas sem issue. A pessoa não sabe que foi o limite do GitHub, nem quanto esperar para tocar `i` de novo.

## What Changes

- O lote espera 2 segundos entre o fim de um problema e o começo do seguinte.
- Quando a criação de uma issue (ou de um rótulo) do lote esbarra no limite do GitHub, o lote não para na hora. O limite é o `gh` sem resposta no prazo, ou um erro que fala em `timeout`, `rate limit`, `submitted too quickly` ou `HTTP 429`. O lote espera 60 segundos e refaz o mesmo problema, até 3 repetições.
- Quando a tentativa limitada foi um `gh issue create` sem resposta, o lote relê as issues com o rótulo `manual-tecnico` antes de repetir. Se a issue daquele problema apareceu (a tentativa acabou criando), liga o problema a ela e segue, sem criar outra.
- Enquanto espera, a lista mostra `o GitHub limitou a criação: tento <k> de <n> de novo em 60 s (repetição <r> de 3)`.
- Se as 3 novas tentativas também esbarrarem no limite, o lote para com `parou em <k> de <n>: o GitHub limitou a criação; i de novo em alguns minutos continua de onde parou`.
- Os outros erros do `gh` (sem permissão, validação, rede) continuam parando o lote na hora, como hoje. O cenário "Falha na terceira", que usava `HTTP 403: rate limit` como exemplo de erro comum, passa a usar `HTTP 422: Validation Failed`.
- Se o mod recarregar no meio de um lote, a linha de progresso some e o botão volta, para o `i` retomar. Hoje a linha fica presa e o botão não volta até a sessão recomeçar.
- O `a` de uma issue só não muda.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `github-issues`: "Criação do lote" ganha o espaçamento entre as issues; "Parada no primeiro erro" passa a excluir o limite do GitHub e troca o exemplo do cenário "Falha na terceira"; entram os requisitos "Limite do GitHub no lote", "Aviso da espera pelo limite", "Releitura antes de repetir", "Parada pelo limite do GitHub" e "Lote interrompido pela recarga".

## Impact

- `mods/ec-studio/hooks/issues/problems.tsx`: o lote deixa de ser um laço dentro do toque e passa a andar uma issue por vez, em temporizadores do motor (ver design).
- `mods/ec-studio/hooks/issues/gh.ts`: classificar uma falha como limite do GitHub.
- `mods/ec-studio/tests/spec.test.tsx`: os testes do lote passam a avançar o relógio de mentira, e ganham os cenários novos.
- `mods/ec-studio/README.md`: o parágrafo do lote cita a espera e a repetição.
- Um lote de 170 problemas leva cerca de 6 minutos, e mais se o GitHub limitar.
