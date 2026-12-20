## Why

O ec-studio mostra arquivos, diffs, git, specs e o projeto, mas nada sobre os testes. Para saber se a suíte passa, onde falta cobertura, que teste ficou lento ou anda instável, ou que cenário de uma change ainda não tem teste, a pessoa sai do painel e lê a saída crua do runner, sem histórico. Esta é a primeira de três changes pedidas: a aba Testes. O agent de carga e os agents de refatoração e otimização vêm depois e vão se apoiar nela.

## What Changes

- Nova aba **6 Testes** (`Tst` na doca), entre Projeto e o Workbench, com quatro sub-abas: **Execução**, **Cobertura**, **Lentos** e **Specs**.
- **BREAKING:** `ctrl+x 6`, no prompt, passa a levar à aba Testes, e o Workbench passa para `ctrl+x 7`. O `keybindings.example.json`, o README e o `scripts/install-keybindings.sh` mudam junto. O instalador reconhece o `ctrl+x 6` antigo do ec-studio e o migra; uma tecla ligada a outra coisa continua só com o aviso.
- **Aprovação do config:** um `qualidade/config.json` que o painel não gravou, ou que mudou, só roda depois de dois toques mostrando o comando. A aprovação fica fora do repositório.
- **Workbench:** a coluna direita mostra a falha completa, os testes de um arquivo, as linhas sem cobertura ou os cenários sem teste.
- **Detecção do runner** pela stack do projeto: Pest, PHPUnit, Vitest, Jest, pytest, `go test` e `claude plugin test`. O comando detectado, o de cobertura, os formatos e os argumentos que fazem o runner gravar o resultado ficam em `qualidade/config.json`, que a pessoa pode editar.
- **Execução:** rodar todos os testes, os do arquivo do cursor ou só os que falharam; ver o resultado por arquivo e por teste, com a mensagem da falha; `y` manda a falha ao agente da sessão.
- **Cobertura:** uma tecla separada roda com cobertura e mostra a cobertura total, a de cada arquivo (as menores primeiro) e a diferença para a execução com cobertura anterior. Sem a ferramenta de cobertura instalada, a aba diz o que falta.
- **Lentos:** os testes mais lentos da última execução, e os instáveis, que trocaram de resultado duas ou mais vezes nas últimas execuções completas.
- **Specs:** para cada spec e cada change ativa do OpenSpec, quantos cenários têm teste e quais não têm. Um cenário tem teste quando o título de algum teste começa com o nome dele.
- **Histórico** em `qualidade/execucoes/`, um JSON por execução, com as 30 mais recentes guardadas (mais a última completa e a última com cobertura), gravado de forma atômica e com uma trava para uma execução por vez no projeto. A aba o lê ao abrir.
- A leitura dos resultados fica num script novo, `skills/qualidade/scripts/qualidade.py`, como o `manual.py` do Manual técnico. A skill `qualidade` já serve para perguntar ao Claude sobre a última execução; os agents entram nas changes 2 e 3.

## Capabilities

### New Capabilities

- `test-management`: a aba Testes, que cobre a detecção e a configuração do runner, a execução, o resultado, a cobertura, os lentos e instáveis, a ligação com os cenários do OpenSpec e o histórico em `qualidade/`.

### Modified Capabilities

- `studio-modal-keyboard`: "Atalhos do prompt" ganha a aba 6 e passa o Workbench para `ctrl+x 7`; "Instalação dos atalhos" ganha a migração do `ctrl+x 6` antigo; entra "Teclas da aba Testes".
- `studio-pane-layout`: "Linha das abas" ganha a sexta aba e a linha de sub-abas da aba Testes.

## Impact

- `mods/ec-studio/hooks/tabs.ts`: `TABS`, os acordes, `TAB_KEYS` e as sub-abas da aba Testes.
- `mods/ec-studio/types/index.d.ts`: `Tab` ganha `tests`, e o estado ganha `ec-studio.tests`.
- Pastas e arquivos novos: `mods/ec-studio/hooks/tests/` (a aba e o estado) e `mods/ec-studio/skills/qualidade/` (o script e um `SKILL.md` mínimo).
- `mods/ec-studio/hooks/register.tsx`, `hooks/pane/chrome.tsx` e `hooks/workbench/body.tsx`: desenhar a aba, a linha de sub-abas e a coluna do Workbench.
- `$.store`: a lista de configs aprovados por projeto.
- `mods/ec-studio/keybindings.example.json`, `scripts/install-keybindings.sh`, `scripts/check-docs.mts` e `mods/ec-studio/README.md`.
- Testes em `mods/ec-studio/tests/` e em `scripts/test-scripts.sh`.
- Nos projetos, uma pasta `qualidade/` nova.
