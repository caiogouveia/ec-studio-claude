## Context

O `scripts/release.sh` roda quatro conferências antes de subir a versão: `claude plugin validate`, `claude plugin test`, `node scripts/check-docs.mts` e `scripts/test-scripts.sh`. No macOS local, os testes do mod levaram 57 s, e os dos scripts, 25 s.

Conferido no macOS, com `HOME` vazio e ambiente limpo: `validate` e `test` funcionam sem login. O instalador oficial (`https://claude.ai/install.sh`) aceita uma versão exata como argumento.

`scripts/test-scripts.sh` procura nas fixtures o nome do usuário da máquina. Nos runners do GitHub esse usuário é `runner`, e a palavra aparece em 17 arquivos de fixture de CI. A checagem falharia sempre.

## Goals / Non-Goals

**Goals:**
- Um comando reproduz o CI numa máquina local.

**Non-Goals:**
- Cache, publicação ou relatório de cobertura.
- Rodar o mod dentro de uma sessão real.

## Decisions

**D1. `scripts/check.sh` guarda a lista das conferências.** O `release.sh` e o workflow o chamam. Sem argumento, roda todas e para na primeira falha, como hoje. O release mantém a ordem: conferir, e só depois mexer na versão.

**D2. Uma matriz com `ubuntu-latest` e `macos-latest`, com `fail-fast: false`.** O macOS usa o `/bin/bash` 3.2 do sistema, que é o que a change `macos-support` promete suportar. Por isso o workflow chama `/bin/bash scripts/check.sh`, sem depender do bash que o runner tenha a mais.

**D3. A versão do Claude Code fica em `.github/claude-code-version`.** É uma linha só, começando em `2.1.355`, a versão em que esta proposta foi conferida. O passo de instalação a passa ao instalador oficial. Com a mais recente, um pull request poderia quebrar sem ter culpa. Alternativa: o pacote do npm, que acrescentaria um segundo caminho de instalação.

**D4. Node 24 pelo `actions/setup-node`.** O `check-docs.mts` depende de o Node tirar os tipos sozinho. As actions são só as oficiais do GitHub, fixadas na versão maior (`actions/checkout@v7`, `actions/setup-node@v7`).

**D5. Permissões mínimas.** `permissions: contents: read`, `persist-credentials: false` no checkout e o evento `pull_request`, nunca `pull_request_target`, para o código de um fork não rodar com acesso ao repositório.

**D6. No CI, a checagem de dados pessoais ignora o usuário e o nome da máquina.** Com `GITHUB_ACTIONS=true`, ela procura só `/home/`. Na máquina de quem grava as fixtures, onde ela importa, nada muda. Alternativa: comparar a palavra inteira, que não resolve, porque `runner` aparece inteira nas fixtures.

**D7. `concurrency` por pull request, com `cancel-in-progress`.** No `main`, cada push termina a sua execução. O limite é de 15 minutos por job.

## Risks / Trade-offs

- [O `claude plugin test` se comporta de outro jeito no Linux sem login] → o primeiro run mostra. Se pedir login, a change volta para o design: o CI não terá segredo.
- [O instalador é baixado da internet a cada execução] → a versão é fixa e a fonte é a oficial. Se ele estiver fora do ar, o job falha com a causa.
- [Num fork, o Actions vem desligado] → a seção do README diz como ligar.
- [Minutos de macOS custam mais em repositório privado] → o repositório é público hoje.

## Migration Plan

1. Entrar depois da `macos-support`.
2. Abrir um pull request com o workflow e ver os dois jobs passarem.
3. O dono do repositório pode então exigir os dois jobs no `main`.

Para desfazer, basta apagar o workflow. O `check.sh` continua servindo ao release.
