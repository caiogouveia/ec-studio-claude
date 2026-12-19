# Proposal

## Why

O Manual Técnico (uma página HTML por módulo, problemas por urgência, benchmarks, mantido por subagentes e por um script) só existe no corePlatform, como uma cópia presa a Laravel, a dois repositórios e a um tema. Ver se o manual envelheceu, que código ficou sem módulo ou quantos críticos há exige rodar comandos e ler a saída no chat, e nenhum outro projeto pode ter o mesmo manual sem copiar tudo à mão.

## What Changes

- **O manual entra no plugin:** a skill `manual-tecnico`, o `manual.py`, as referências e os templates passam a `mods/ec-studio/skills/manual-tecnico/`, como `ec-studio:manual-tecnico`. Os cinco comandos `/manual:*` viram modos da skill (`/ec-studio:manual-tecnico status | atualizar <NN…|alterados|todos> | indice | novo-modulo <nome> | benchmark <change> | criar`). `manual/` e `manual-tecnico/` saem da raiz do repositório.
- **Skill genérica:** o `SKILL.md`, as referências e o prompt deixam de citar o corePlatform, o coreFrontend, o OceanBlue e o CLAUDE.md dele; o que é do corePlatform fica só nos padrões do script.
- **Generalização do script:** o que é fixo do corePlatform vem de `manual_tecnico/dados/config.json`: os repositórios (um ou mais, com nome), as raízes de código de domínio para a cobertura, a descrição da stack e as regras de segurança que entram no prompt do subagente, e as métricas de código do índice. Sem `config.json`, o script usa os valores de hoje (os do corePlatform), então um manual existente funciona sem mudar nenhum arquivo.
- **Saídas para o painel:** `status --json` (já existe), `cobertura --json` e um subcomando novo `painel --json`, que junta módulos (com problemas por urgência), críticos, benchmarks e a validação. O script deixa de exigir rodar dentro do corePlatform: acha `manual_tecnico/` a partir da raiz do git, ou recebe `--raiz`.
- **Tema neutro:** o plugin traz os assets de um manual novo (`style.css` neutro claro e escuro, sem logotipo, `diagramas.js`, `_template_modulo.html`, `_template_benchmark.html`), copiados para `manual_tecnico/assets/` na criação. O tema de um projeto é o `style.css` dele; trocar o tema é trocar esse arquivo.
- **Sub-abas na aba Projeto:** `Resumo` (o que a aba mostra hoje) e `Manual`. A sub-aba Manual mostra:
  - os módulos, com alterações desde a análise e `DESATUALIZADO`;
  - o código sem módulo, por grupo;
  - os problemas por urgência e a lista de críticos;
  - os benchmarks, do mais recente ao mais antigo;
  - o resultado da última validação.
- **Ações da sub-aba Manual:**
  - o painel roda sozinho, só leitura, o `painel --json`, que junta status, cobertura e validação numa chamada (ao abrir, ao `r`, depois de `i` e no fim de cada turno);
  - regenerar o índice pede dois toques;
  - atualizar módulos (o do cursor, os desatualizados), módulo novo, benchmark e criar manual põem o pedido da skill no prompt, sem enviar, e o rótulo diz o custo estimado;
  - abrir o `index.html` ou a página do módulo no navegador.
- **Projeto sem manual:** a sub-aba diz que não há manual e oferece `criar manual`, que põe no prompt o pedido para o agente propor `config.json` e os módulos iniciais a partir do código.
- O mapa de teclas, a ajuda, o README e o `check-docs` ganham as sub-abas e as teclas novas da aba Projeto.

## Capabilities

### New Capabilities

- `tech-manual`: o Manual Técnico de um projeto: a skill e o script no plugin, a configuração por projeto, a compatibilidade com manuais existentes, as saídas para o painel, o tema neutro, a criação de um manual novo e as regras de segurança (só ler código, sem segredos).

### Modified Capabilities

- `project-overview` (criada pela change `port-ec-studio-claude-code`): a aba Projeto ganha as sub-abas Resumo e Manual, e a sub-aba Manual com o que mostra e as ações.

## Impact

- Novo: `mods/ec-studio/skills/manual-tecnico/` (SKILL.md, `scripts/manual.py`, `references/`, `assets/` com o tema neutro e os templates).
- `mods/ec-studio/hooks/project/`: leitura do manual (rodar o script, guardar o resultado num átomo), a sub-aba Manual e as ações; `tab.tsx` passa a desenhar a sub-aba Resumo.
- `mods/ec-studio/hooks/tabs.ts`, `pane/chrome.tsx` (linha de sub-abas também na aba Projeto), `workbench/body.tsx` (duas colunas no Manual).
- `mods/ec-studio/types/index.d.ts`, `repo.ts`: o estado do manual e a sub-aba da aba Projeto.
- `mods/ec-studio/README.md`, `scripts/check-docs.mts`.
- Testes: `tests/project.test.tsx` e testes do script (`python3 -m unittest`, ou casos em TypeScript rodando o script num diretório temporário).
- Remove da raiz: `manual/` e `manual-tecnico/`.
- Dependência: `python3` para a sub-aba Manual.
