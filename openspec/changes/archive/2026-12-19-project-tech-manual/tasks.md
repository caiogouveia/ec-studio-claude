# Tasks

Regra de pronto para toda tarefa com teste: cada `#### Scenario` das specs que a tarefa cobre tem um teste com o nome do cenário.
- Os testes do script ficam em `mods/ec-studio/skills/manual-tecnico/tests/test_manual.py` e rodam com `python3 -m unittest discover mods/ec-studio/skills/manual-tecnico/tests`.
- Os do painel ficam em `mods/ec-studio/tests/project.test.tsx` e rodam com `claude plugin test mods/ec-studio`.
- `VERIFY.md` segue o formato do `VERIFY.md` da change `port-ec-studio-claude-code`: uma seção por tarefa, com a data, os passos, o esperado, o visto e se passou.

## 0. Antes de começar

- [x] 0.1 Confirmar que a change `port-ec-studio-claude-code` está arquivada (`openspec list --json` sem ela, e `openspec/specs/project-overview/spec.md` existe). Se não estiver, parar e avisar: os grupos 4 e 5 mexem em arquivos que ela cria.

## 1. A skill no plugin e a referência do corePlatform

- [x] 1.1 Copiar `manual-tecnico/` para `mods/ec-studio/skills/manual-tecnico/` (sem `__pycache__`). Guardar a fonte inteira original (`manual-tecnico/` e `manual/`) em `tests/fixtures/original/`, para comparação, antes de mudar qualquer arquivo copiado. Verificar com `claude plugin validate mods/ec-studio` e com a skill listada como `ec-studio:manual-tecnico`.
- [x] 1.2 Montar a fixture `core` no formato do corePlatform. O teste a cria num diretório temporário:
  - dois repositórios git, `backend` (com arquivos em `app/`) e `frontend`, com autor e datas fixos nos commits (`GIT_AUTHOR_DATE` e `GIT_COMMITTER_DATE`);
  - `modulos.json` com o `analisado` de cada módulo no hash do commit base;
  - mais 4 arquivos alterados no escopo do módulo 02, para ele ficar desatualizado;
  - três resumos (um com um crítico), um benchmark, o consolidado e os templates.

  O teste de referência roda o script original na fixture. A comparação é byte a byte, depois de trocar o diretório temporário por `<RAIZ>` e de normalizar a data de geração do `index.html`.
- [x] 1.3 Montar a fixture `py`: um repositório só, `src/app/` com alguns arquivos Python, `config.json` com `repositorios: { "app": "." }`, dois módulos e um resumo. Verificar com o teste dela carregando sem erro. Verificar com o teste passando contra o original duas vezes seguidas, com a mesma saída.

## 2. Generalizar o script

- [x] 2.1 `achar_raiz` com `--raiz`, a subpasta de primeiro nível e o código 2 (D3), sem `sys.exit` no import. Verificar com os cenários "Sem manual" e "Manual numa subpasta".
- [x] 2.2 `config.json`, `PADRAO_COREPLATFORM` e `PADRAO_NEUTRO` (D2). Verificar com os cenários "Projeto Python", "Configuração parcial" e "Manual do corePlatform". Neste último, as saídas de `status`, `cobertura`, `indice`, `validar` e `prompt` são iguais às do original na fixture `core`.
- [x] 2.3 Validação do `config.json` (D2). Verificar com o cenário "Regex inválida" e com testes de:
  - JSON inválido: código 3, sem traceback;
  - campo desconhecido: aviso;
  - repositório inexistente: erro.
- [x] 2.4 Prompt do subagente com a stack e as regras da configuração: `references/prompt-modulo.md` com `{{STACK}}` e `{{PROIBIDOS}}` no lugar do texto Laravel; sem `config.json`, o texto de hoje. Verificar com o cenário "Regras no prompt" e com o prompt da fixture `core` igual ao do original.
- [x] 2.5 `cobertura --json` e `painel --json` (D4), com críticos agrupados, a cobertura embutida e os erros de leitura em `validacao`. Verificar com:
  - o cenário "Leitura do painel";
  - testes de resumo ausente e de crítico repetido em dois módulos;
  - o `git status` da fixture igual antes e depois.
- [x] 2.6 Valores do projeto conferidos e análise que o git não acha. Verificar com os cenários "Hash suspeito" e "Commit sumido", e com testes de caminho com `../`, caminho absoluto e glob fora da raiz.
- [x] 2.7 Segredos: padrões fixos e os do `config.json`, linha cortada em 10 000 caracteres e nenhum valor em nenhuma saída. Verificar com o cenário "Chave na página", um padrão vindo do `config.json` e testes de que o valor não aparece no `painel --json`, nem na mensagem de validação, nem no `txt`/`evid` de um problema.
- [x] 2.8 `indice` atômico (temporário e `os.replace`). Verificar com um teste que interrompe a escrita e encontra o `index.html` anterior intacto.
- [x] 2.9 Tema próprio: `indice` e `validar` não tocam nos assets de um manual existente. Verificar com o cenário "Tema próprio": o hash do `style.css` é igual antes e depois, e nada é copiado de `assets/novo/`.
- [x] 2.10 Pôr os testes do script em `scripts/test-scripts.sh` e fazer o `scripts/release.sh` rodar `scripts/test-scripts.sh` antes de subir a versão. Verificar com `scripts/test-scripts.sh` mostrando os testes do manual, e com o `release.sh` parando quando um deles falha.

## 3. Tema neutro e skill genérica

- [x] 3.1 `assets/novo/` (D8): `style.css` neutro claro e escuro, `diagramas.js` lendo as variáveis e templates sem logotipo. Verificar com testes de que toda classe dos templates existe no `style.css` e de que não há `url(http` nem `@import`. O cenário "Manual novo abre sem internet" é conferido à mão e anotado no `VERIFY.md`.
- [x] 3.2 `criar` para na configuração. Verificar com o cenário "Criar não gera páginas", conferido na 3.4.
- [x] 3.3 Reescrever o `SKILL.md` com os seis modos e as referências em texto genérico, e escrever `references/criar.md` (D1, D9). O Fluxo 5 busca a change nos repositórios do `config.json`, e a seção Visual fala do tema do projeto. Verificar:
  - com o cenário "Benchmark noutro projeto";
  - com `grep -rniE 'corePlatform|coreFrontend|OceanBlue|guard-destructive|\.claude/skills' mods/ec-studio/skills/manual-tecnico --exclude-dir=tests`, que só pode achar os comentários de `PADRAO_COREPLATFORM`.
- [x] 3.4 Num Claude Code real, num repositório de teste criado em `$TMPDIR` a partir da fixture Python, conferir os cenários:
  - "Atualizar pela skill", só até o prompt e o disparo do subagente de um módulo pequeno;
  - "Script do plugin";
  - "Confirmação antes de gravar";
  - "Criar não gera páginas".

  Anotar no `VERIFY.md`.

## 4. Sub-abas da aba Projeto

- [x] 4.1 `View.projectSubtab`, `PROJECT_SUBTABS`, linha de sub-abas em `chrome.tsx` e `[`/`]` na aba Projeto (D6); o Resumo é o `drawProjectTab` de hoje. Verificar com os cenários "Repositório com mudanças", "Fora de um repositório", "Sub-aba ao abrir" e "Sub-aba guardada", e com os testes atuais de `project.test.tsx` e do `/ec-projeto` verdes.
- [x] 4.2 Palavras de `[`/`]` no mapa e o README da aba Projeto. Verificar com `node scripts/check-docs.mts`.

## 5. A sub-aba Manual

- [x] 5.1 `project/manual.ts` e o átomo `manual` (D5): estados, fila única, `MANUAL_MS` e os gatilhos. Verificar com:
  - os cenários "Atualizar à mão" e "Depois de o agente atualizar";
  - o cenário "Leitura lenta", com e sem resultado anterior (o mock do processo devolve o tempo esgotado);
  - um teste do argv, com `--raiz` na raiz do git;
  - um teste de que o desenho não roda o script.
- [x] 5.2 Desenho das seções e do detalhe do cursor (D7). Verificar com os cenários "Módulo desatualizado", "Críticos", "Detalhe do cursor" e "Projeto sem manual", e com testes de:
  - detalhe de `crit:` e `val:`, e `? alterados`;
  - `no-python` e tempo esgotado como estados diferentes;
  - falha do script com a primeira linha.
- [x] 5.3 Ações ao prompt `u` e `c`, com os rótulos de custo. Verificar com:
  - os cenários "Atualizar os desatualizados" e "Nada desatualizado";
  - um teste de `u` num módulo (`atualizar 05`, `~15 min, ~250 mil tokens`);
  - um teste de `c` só sem manual;
  - um teste de que `$.prompt.submit` nunca é chamado.
- [x] 5.4 Campos de `n` e `b`, com limpeza do texto e checagem da change. Verificar com os cenários "Módulo novo" e "Benchmark de change inexistente", e com testes de Esc, vazio, quebra de linha e `/` inicial.
- [x] 5.5 Ações do painel `i` (dois toques, na fila) e `o`. Verificar com:
  - os cenários "Regenerar o índice", "Validação acusa segredo" e "Arquivo suspeito";
  - um teste do argv do `xdg-open`, com caminho absoluto;
  - um teste de link simbólico para fora do manual, recusado;
  - um teste de `i` durante uma leitura, que roda depois dela.
- [x] 5.6 Workbench em duas colunas para a sub-aba Manual (D7). Verificar com o cenário "Detalhe do módulo".
- [x] 5.7 `TAB_KEYS.project` com as seis teclas e o `r`, e o README (a sub-aba Manual, a skill e o `python3` como requisito). Verificar com o cenário "Ajuda na sub-aba Manual", com `node scripts/check-docs.mts` e com o teste "every key a tab draws in CODE is in the map".

## 6. Integração

- [x] 6.1 Remover `manual/` e `manual-tecnico/` da raiz do repositório com `rm -r` (elas não estão no git), só depois de conferir com `diff -r` que `tests/fixtures/original/` tem tudo. Verificar com `git status` sem as duas pastas e com os testes do grupo 2 ainda passando, usando `tests/fixtures/original/`.
- [x] 6.2 Rodar `claude plugin validate mods/ec-studio`, `claude plugin test mods/ec-studio`, `scripts/test-scripts.sh` (que roda os testes do script) e `node scripts/check-docs.mts`. Pronto quando os quatro passam.
- [x] 6.3 No corePlatform, só leitura:
  - rodar `status --json`, `cobertura --json` e `validar` com a cópia dele e com o script do plugin (`--raiz`), e comparar as saídas;
  - comparar o `indice` num clone temporário (`git clone --local` em `$TMPDIR`), nunca no corePlatform;
  - abrir a sub-aba Manual sem teclar `i`, `u`, `n`, `b` nem `c`, e conferir que os números batem.

  Depois, num repositório de teste em `$TMPDIR`, criar um manual pelo `c`. Anotar tudo no `VERIFY.md`.

## Workflow follow-up

- Publicar com `scripts/release.sh minor`.
