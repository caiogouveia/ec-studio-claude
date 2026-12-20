---
change: manual-problems-bulk-pacing
created: 2026-12-20
depends_on: []
issues: []
---

# Intent: o lote de issues do manual espera e repete quando o GitHub limita

## Pedido original

> as issue sao criadas em lote mas param no meio  com timeout por que ?

Depois da explicação (o lote cria uma issue atrás da outra, sem pausa, e o GitHub deixa de responder depois de umas 80 seguidas), e da oferta "abrir uma change para o lote espaçar e repetir quando o GitHub limitar a criação":

> sim, abre a change para espaçar e repetir no lote

## Problema

No `ec-studio-claude`, o manual tem 170 problemas. O segundo lote (`i` duas vezes) criou 81 issues em 114 segundos (#20 a #100) e parou: o `gh issue create` seguinte passou dos 60 segundos, e o lote disse `parou em …` com o erro de tempo esgotado. 71 problemas ficaram sem issue. Para terminar, a pessoa precisa adivinhar quanto esperar e tocar `i` de novo, várias vezes, sem saber que o motivo foi o limite do GitHub.

## Objetivo

Um lote grande cria todas as issues sem a pessoa intervir: espaça as criações e, quando o GitHub limita, espera e tenta a mesma issue de novo, sem duplicar nenhuma.

## Fora de escopo

- O `a` de uma issue só (do problema, da change ou nova): continua como está.
- Mudar o que vai em cada issue (título, corpo, rótulos, marca) ou a ordem do lote.
- Retomar sozinho um lote interrompido por recarga do mod ou fim da sessão: o `i` de novo continua sendo o jeito de retomar.
- Rótulos e issues antigas.
- Dois lotes ao mesmo tempo no mesmo repositório (duas sessões ou duas pessoas): a única defesa continua sendo a releitura no começo de cada lote, como hoje.

## Critérios de sucesso

- Entre uma issue e a seguinte do lote há uma espera.
- Quando a criação de uma issue esgota o tempo ou o GitHub responde que limitou a criação, o lote espera e tenta a mesma issue de novo, algumas vezes, antes de parar.
- Nenhuma repetição cria uma segunda issue para um problema cuja issue o GitHub já mostra (na busca do título ou na releitura das ligações). Uma issue que o GitHub só registra depois dessas duas conferências pode duplicar; o risco já existe hoje e não some com esta change.
- Enquanto espera o GitHub, a lista diz que está esperando o limite do GitHub e quando tenta de novo.
- Se o lote parar pelo limite, o aviso diz que foi o limite do GitHub e que o `i` retoma de onde parou.
- O `i` retoma também depois de uma recarga do mod no meio do lote. Com lotes de minutos, a recarga fica provável, e hoje a linha de progresso ficaria presa e esconderia o botão.
- Um erro que não é de limite (sem permissão, validação) continua parando o lote na hora, como hoje.
- Cada cenário novo ou alterado tem um teste em `tests/spec.test.tsx`.

## Premissas e restrições

- A causa é o limite secundário do GitHub para criação de conteúdo; foi deduzida dos horários das issues, não da resposta do GitHub. A change trata as duas formas (tempo esgotado e erro de limite) do mesmo jeito.
- Os tempos (espera entre issues, espera antes de repetir, número de tentativas) são escolhas do design, não pedidos do usuário.
- O mod roda dentro do motor de plugins do Claude Code, que limita o tempo próprio de cada hook: as esperas não podem ficar dentro do handler do toque.
