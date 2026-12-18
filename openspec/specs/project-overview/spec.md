# project-overview Specification

## Purpose

Mostra, na aba Projeto do ec-studio e no comando `/ec-projeto`, o essencial do projeto em que a sessão está (identidade, estado do git, linguagens e stack), coletado pelo próprio ec-studio, sem outro plugin.

## Requirements

### Requirement: Aba Projeto sem outro plugin
A aba Projeto SHALL mostrar os dados do projeto com só o ec-studio instalado. O ec-studio MUST NOT ler `project.json` nem depender de outro plugin para essa aba.

#### Scenario: Só o ec-studio instalado
- **WHEN** nenhum outro mod está instalado e a pessoa abre a aba Projeto (`5` em CODE ou `ctrl+x 5`)
- **THEN** a aba mostra o nome do projeto, o git, as linguagens e a stack

#### Scenario: Arquivo antigo na pasta da sessão
- **WHEN** existe um `project.json` antigo em `$XDG_RUNTIME_DIR/claude-mods/<sessão>/` com outro nome de projeto
- **THEN** a aba ignora o arquivo e mostra o que o ec-studio coletou

### Requirement: O que a aba Projeto mostra
A aba Projeto SHALL mostrar, nesta ordem: o nome do projeto (raiz do git, ou a pasta fora de um repositório), a versão quando houver, o caminho e o remoto `origin`; a seção git com branch, à frente/atrás, conflitos, staged, modificados, novos e stashes (ou `✓ limpo`) e os últimos 3 commits; a seção linguagens com a barra multicolorida e uma linha por linguagem; e a seção stack, em chips.

#### Scenario: Repositório com mudanças
- **WHEN** a pasta é um repositório na branch `main`, 2 commits à frente, com 1 arquivo em stage
- **THEN** a aba mostra `main ↑2` e `● 1 staged`, sem `✓ limpo`

#### Scenario: Fora de um repositório
- **WHEN** a pasta não é um repositório git
- **THEN** a seção git diz "sem git nesta pasta" e as outras seções aparecem

### Requirement: Fontes da versão e das linguagens
A versão SHALL vir de `package.json`, `composer.json`, `pyproject.toml`, `Cargo.toml` ou `VERSION`. As linguagens SHALL ser a proporção por bytes dos arquivos rastreados pelo git, ignorando `vendor/`, `node_modules/`, `dist/`, `build/`, `.venv/`, `third_party/`, `public/build/` e `*.min.js`.

#### Scenario: Pastas de terceiros não contam
- **WHEN** a maior parte dos bytes rastreados está em `vendor/`
- **THEN** a barra de linguagens desconsidera esses arquivos

### Requirement: Detecção da stack
A stack SHALL listar, sem repetir e nesta ordem: até 3 frameworks do `package.json` (Next.js, Nuxt, Astro, SvelteKit, React, Vue, Svelte, Express, Vite, Tailwind) e o gerenciador (bun, pnpm, yarn ou npm); Laravel ou Composer; uv, Poetry, pyproject ou pip; Cargo; Go mod; Bundler; Ansible; Docker; Nix; e just ou make.

#### Scenario: Projeto Node com pnpm
- **WHEN** a raiz tem `package.json` com versão `1.4.2` e dependência `react`, e um `pnpm-lock.yaml`
- **THEN** a aba mostra `v1.4.2` e a stack `React · pnpm`

### Requirement: Quando os dados são atualizados
Os dados do projeto SHALL ser lidos de novo ao iniciar a sessão, ao fim de cada turno, ao mudar de diretório, a cada 20 segundos, ao tocar em atualizar (`r`) e ao rodar `/ec-projeto`. Duas leituras MUST NOT rodar ao mesmo tempo: um pedido que chega durante uma leitura agenda uma única leitura nova logo depois dela, e quem pediu espera essa leitura. Cada comando da leitura tem limite de 10 segundos.

#### Scenario: Commit feito pelo Claude
- **WHEN** o Claude faz um commit durante um turno
- **THEN** ao fim do turno a aba mostra o hash e o assunto do commit novo

#### Scenario: Troca de diretório durante uma leitura
- **WHEN** uma leitura está em andamento e a sessão muda de diretório
- **THEN** quando a leitura em curso termina, roda outra, e a aba passa a mostrar o projeto do diretório novo

#### Scenario: Leitura falha ou demora
- **WHEN** o `git ls-files` passa de 10 segundos ou o `git` não está instalado
- **THEN** a seção afetada fica sem dado, as outras aparecem e o painel continua respondendo

### Requirement: Comando /ec-projeto
`/ec-projeto` SHALL ser um comando do ec-studio que pede uma leitura, espera ela terminar e imprime no chat o resumo do projeto (nome, versão, caminho, git, remoto, último commit, linguagens e stack), com o painel aberto, recolhido ou sem doca. Sem nenhum dado, ele imprime `Não consegui ler o projeto.`

#### Scenario: /ec-projeto logo no início
- **WHEN** a primeira leitura da sessão ainda não terminou e a pessoa roda `/ec-projeto`
- **THEN** o comando espera a leitura e imprime o resumo, nunca um resumo vazio

#### Scenario: Painel recolhido
- **WHEN** o painel está recolhido e a pessoa roda `/ec-projeto`
- **THEN** o chat recebe o resumo e o painel continua recolhido

### Requirement: Lugar único do estado do git
A aba Projeto SHALL ser o único lugar que resume branch, à frente/atrás e limpo/sujo do projeto. O cabeçalho do painel e a status line MUST NOT repetir esses dados. A aba Git continua mostrando o branch e o que mais precisar para operar.

#### Scenario: Status line sem branch
- **WHEN** o painel está aberto num repositório limpo
- **THEN** a status line não mostra o branch nem `✓ limpo`, e a aba Projeto mostra os dois
