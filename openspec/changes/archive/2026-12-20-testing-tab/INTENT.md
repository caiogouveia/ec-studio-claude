---
change: testing-tab
created: 2026-12-20
depends_on: []
issues: []
---

# Intent: aba 6 Testes, com execução, cobertura, lentos e instáveis, e ligação com o OpenSpec

## Pedido original

> Use a skill openspec-propose para propor uma nova change: implementar 6 Testes , com gestao de testes e cobertura, inclusive com agents especialistas em criar testes de carga , agents pra verificar momentos de refatorar o codigo e otimizar a aplicaçao, me entreviste para clarificar as duvidas

## Entrevista (2026-12-20)

- Projetos: qualquer projeto que o painel abre. O runner é detectado pela stack (Pest/PHPUnit, Vitest/Jest, pytest, go test, `claude plugin test`).
- A aba mostra e faz quatro coisas: rodar e ver o resultado; cobertura; testes lentos e instáveis; ligação entre os cenários do OpenSpec e os testes.
- Testes de carga com k6, só contra alvo local (site do lerd ou servidor de desenvolvimento).
- Os agents de refatoração e otimização entregam um relatório por urgência (Crítica, Alta, Média, Baixa), como o Manual técnico. Quem decide o que fazer é a pessoa.
- Os agents rodam só sob demanda (uma tecla ou uma skill).
- O histórico e os relatórios ficam numa pasta `qualidade/` no projeto, versionada.
- Divisão em 3 changes, em sequência: 1) a aba Testes (esta); 2) o agent de carga com k6; 3) os agents de refatoração e otimização.
- O cenário se liga ao teste pelo nome: o título do teste começa com o nome do cenário.
- O comando de testes é detectado e gravado num config da pasta, que a pessoa pode editar.
- A cobertura roda por uma tecla separada.
- A aba Testes fica com `ctrl+x 6`, e o Workbench passa para `ctrl+x 7`.
- Na revisão: um `qualidade/config.json` que o painel não gravou (vindo de um clone, ou editado) só roda depois de dois toques, com a aprovação guardada fora do repositório; e a aba Testes entra no Workbench como as outras abas.

## Problema

O painel não diz nada sobre os testes do projeto. Para saber se a suíte passa, qual arquivo está sem cobertura, qual teste ficou lento ou anda falhando às vezes, ou quais cenários de uma change ainda não têm teste, a pessoa sai do painel, roda o comando à mão e lê a saída crua. Nada fica guardado entre uma execução e outra, então não há tendência.

## Objetivo

Uma sexta aba, Testes, roda a suíte do projeto aberto, mostra o resultado e a cobertura com o histórico, aponta testes lentos e instáveis, e diz quais cenários do OpenSpec têm teste.

## Fora de escopo

- O agent de testes de carga (k6), que fica para a change 2.
- Os agents de refatoração e otimização, que ficam para a change 3.
- Escrever ou corrigir testes: a aba mede e mostra, e um `y` manda a falha ao agente da sessão, como nas outras abas.
- Rodar testes sozinha, em segundo plano ou a cada mudança de arquivo: tudo roda sob demanda.
- Instalar ferramentas de cobertura (xdebug, pcov, `@vitest/coverage-v8`, `pytest-cov`): a aba diz o que falta.
- Runners fora da lista detectada: a pessoa ajusta o comando no config, e a aba lê o formato de resultado documentado.

## Critérios de sucesso

- `ctrl+x 6` e a tecla `6` no CODE levam à aba Testes, e a linha das abas mostra `6 Tst` (estreita) ou `Testes` (larga).
- O Workbench abre por `ctrl+x 7`, e quem já tinha `ctrl+x 6` ligado ao Workbench recebe do instalador de atalhos a migração ou um aviso.
- Num projeto com um runner detectável, a aba roda todos os testes, um arquivo ou só os que falharam, e mostra o resultado por arquivo e por teste, com a mensagem da falha.
- Com a tecla de cobertura, a aba mostra a cobertura por arquivo, a total, e a diferença para a execução com cobertura anterior.
- A aba lista os testes mais lentos e os instáveis (que passaram e falharam nas últimas execuções).
- Para cada spec e cada change ativa, a aba mostra quantos cenários têm teste e quais não têm.
- Cada execução fica em `qualidade/`, e a aba lê o histórico de lá ao abrir.
- Um `qualidade/config.json` vindo de um clone não roda sem a pessoa ver o comando e confirmar.
- O `.` abre a aba Testes no Workbench, com o item do cursor na coluna direita.
- Cada cenário novo ou alterado tem um teste: os do painel em `mods/ec-studio/tests/`, os do script em `skills/qualidade/tests/` e os do instalador em `scripts/test-scripts.sh`.

## Premissas e restrições

- Para ler resultados de stacks diferentes, a aba normaliza cada runner num formato comum, como o `manual.py` faz com o manual.
- `qualidade/` é versionada, por escolha do usuário. Para não encher o repositório, guarda um número limitado de execuções.
- A aba segue as regras do painel: teclas na tabela de `hooks/tabs.ts`, confirmação de dois toques só para o que é destrutivo, e esperas longas fora do orçamento dos hooks.
- A troca de `ctrl+x 6` para o Workbench é uma quebra para quem já usa o atalho; o README e o instalador precisam dizer isso.
