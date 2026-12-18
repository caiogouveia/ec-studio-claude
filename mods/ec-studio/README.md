# ec-studio

Painel lateral do Claude Code com cinco abas (Arquivos, Diffs, Git, Specs e Projeto), teclado modal no estilo vim e um Workbench em tela cheia. Junta num mod só o que eram o `ec-ide` e o `ec-spec`, e liga as changes do OpenSpec às issues abertas do projeto no GitHub. O plugin se chama `ec-studio` (`ec-studio@ec-studio`).

## Painel

A primeira linha é a régua `── ec-studio v<versão> ───`. Ela mostra a etiqueta `CODE` (ou `INSERT`) quando o painel tem o teclado, e na ponta ficam o botão de atualizar (`↻`) e o de recolher (`[-]`). Embaixo vêm as abas numeradas: `1 Arq  2 Dif  3 Git  4 Spc  5 Prj` na doca de 46 colunas, e `Arquivos`, `Diffs`, `Git`, `Specs` e `Projeto` a partir de 60 colunas. Na aba Specs, uma segunda linha mostra as sub-abas `Changes  Detalhe  Docs  Deps  Issues`, com a ativa destacada.

- `/ec-studio` abre ou fecha o painel. Ele também abre sozinho quando o terminal tem 144 colunas ou mais.
- `[-]`, ou `-` no CODE, recolhe o painel. A doca fecha, a conversa fica com a largura toda e uma linha `── ec-studio [+] ctrl+x 0 abre` aparece acima do prompt. Um clique nela, ou `ctrl+x 0`, traz o painel de volta na mesma aba e com o mesmo cursor. Recolhido, ele continua assim depois de um reload da sessão.
- `/ec-workbench` (ou `/ec-wb`), `.` no CODE ou `ctrl+x 6` abrem o Workbench, o mesmo painel na janela toda, em duas colunas.
- `/ec-projeto` imprime no chat o resumo da aba Projeto.
- Quando uma aba falha, só ela mostra o erro: o cabeçalho, as outras abas e o rodapé continuam funcionando.

Requisitos: `git`, `hx` (Helix), uma Nerd Font no terminal e, para o modal do Helix, o `herdr`. A aba Specs usa o `openspec`, e a sub-aba Issues usa o `gh`.

## Aba Arquivos

- A lista começa na raiz do projeto, com pastas primeiro e depois arquivos, em ordem alfabética e com ícones pelo tipo. `l` ou um clique entra numa pasta, e `h` sobe, nunca acima da raiz. As pastas `.git` e `node_modules` aparecem, mas só abrem quando a pessoa entra nelas.
- Cada arquivo mostra o seu estado git: `M` modificado, `N` novo, `S` em stage, `D` removido, `!` em conflito (em `error`) e `I` ignorado. Uma pasta mostra o badge mais grave entre os arquivos dela. Fora de um repositório git, nenhum badge aparece.
- `f` filtra a pasta atual pelo nome, sem diferenciar maiúsculas e sem descer às subpastas. O filtro aparece no topo e sai com o `×`, gravando vazio, trocando de pasta ou de aba.
- `l` ou um clique num arquivo abre o **preview** numerado no lugar da lista, e `h` volta para a lista com o cursor no arquivo. O texto é relido do disco a cada atualização. Para um arquivo binário, ou acima de 1 MiB, só aparece um aviso com o tamanho.
- `e`, ou a linha `helix` do preview, abre o arquivo no Helix. Dentro do herdr, ele abre num pane em zoom que fecha quando o Helix sai; fora do herdr, abre no terminal padrão (`xdg-terminal-exec`). O mesmo arquivo não abre duas vezes, e sem `hx` instalado aparece um aviso.
- `y` ou `@` põe `@<caminho>` do arquivo ou da pasta do cursor no prompt, sem enviar, e devolve o teclado ao prompt para a pessoa terminar o pedido.

## Aba Diffs

- A lista mostra cada arquivo com mudança no working tree ou no stage, com o caminho e a contagem `+N -M`. Um arquivo novo não rastreado entra com a contagem das linhas dele. Sem mudanças, a aba diz que a árvore está limpa.
- `f` filtra a lista pelo caminho (`tests/`, `md`), sem diferenciar maiúsculas.
- `l` ou um clique abre o diff do arquivo no lugar da lista: linhas adicionadas em verde (`success`), removidas em vermelho (`error`) e cabeçalhos em `subtle`. O diff é relido a cada atualização, e `h` volta para a lista.
- `e` abre o arquivo no Helix.
- `y` ou `@` põe no prompt um pedido de revisão (`Revise o diff de @<caminho>`), sem enviar, e devolve o teclado ao prompt.

## Aba Git

- **Stage**: a aba lista em duas seções o que está em stage e o que está fora dele. `l` ou um clique num arquivo alterna o stage dele; `a` põe tudo em stage, e `u` tira tudo.
- **Commit**: `m` gera a mensagem a partir do diff em stage, no padrão Conventional Commits e em pt-BR, e a põe no campo para revisão. Quando o branch é `feat/<change>`, ou há uma change do OpenSpec em execução, o pedido ao modelo leva o nome e o objetivo da change. A mensagem nunca cita Claude, IA ou coautoria. Sem nada em stage, `m` só avisa. `i` vai ao campo da mensagem, onde Enter commita; fora dele, `c` commita.
- **Sincronizar**: `s` faz push (com upstream no `origin` quando o branch ainda não tem), `t` faz fetch, e `p` faz pull com merge, sem rebase.
- **Stash**: `w` guarda as mudanças, inclusive as não rastreadas; com a árvore limpa, `w` recupera a mais recente (`pop`). A seção Stash lista as entradas, e cada uma tem `aplicar`, `pop` e `descartar` (dois toques).
- **Branches**: a seção mostra o branch atual, com a ação `renomear` na linha dele, e os outros branches locais e remotos. `l` ou `b` num branch troca para ele; num remoto, cria o local que o acompanha. Fora de uma linha de branch, `b` leva o cursor ao primeiro. `n` cria um branch e troca para ele. `d` deleta o branch do cursor com dois toques; se o git recusar por não estar mesclado, `forçar? d de novo` deleta com `-D`. O branch atual não se deleta.
- **Merge e rebase**: `v` no branch do cursor mostra as opções `merge`, `--no-ff`, `--squash`, `--ff-only` e `rebase` (do branch atual sobre ele), cada uma com dois toques. O `--squash` deixa as mudanças em stage, sem commit de merge.
- **Descartar**: `x` num arquivo fora do stage descarta as mudanças dele com dois toques, sem tocar no stage. Um arquivo novo não rastreado é apagado.
- **Conflitos**: num merge, rebase, cherry-pick ou revert interrompido, uma faixa mostra `continuar` (`o`, sem abrir editor), `pular` (só em rebase) e `abortar` (`z`, dois toques). Cada arquivo em conflito tem `helix`, `nosso` e `deles` (dois toques), `agente` e `resolvido`. O `agente` põe no prompt o pedido de resolver o conflito, com a operação e os dois lados, sem enviar. O `resolvido` recusa enquanto houver `<<<<<<<` ou `>>>>>>>` no arquivo. Num rebase, o git inverte os lados.
- **Últimos commits**: os 10 últimos commits do branch, com hash, assunto e tempo relativo. Os que ainda não foram ao upstream aparecem com `↑`.
- **Worktrees**: a seção lista cada worktree com o branch, o caminho (`../app-feat-x` ao lado da principal) e se está limpa ou suja, com a principal e a desta sessão marcadas. `n` com o cursor na seção abre o campo da nova worktree, criada ao lado da pasta do repositório. `z` remove a do cursor com dois toques; numa suja, `forçar? z de novo` remove com `--force`. A principal e a desta sessão não se removem.

## Aba Specs

A aba acompanha as changes do OpenSpec do projeto e relê o estado a cada 8 segundos, enquanto está à mostra, e logo depois de cada chamada de ferramenta que toca uma change. Ela tem cinco sub-abas, trocadas por `[` e `]` ou pelo clique na linha delas. A sub-aba usada por último volta quando a aba volta.

- **Changes**: as changes ativas, a que está em execução primeiro, com o que ela faz agora (`implementando`, `editando tasks.md`). Cada linha mostra:
  - a barra de tarefas;
  - os chips `I P S D T` (verde pronto, amarelo pronto para escrever, vermelho bloqueado);
  - a revisão (`?N` perguntas abertas, `?✓` revisada);
  - um cadeado quando depende de change não concluída;
  - as issues vinculadas.

  `f` filtra pelo nome. `n` abre o campo da nova change, cujo texto vai para a skill `openspec-propose`.
- **Detalhe**: a change escolhida, com:
  - o objetivo do INTENT.md e as dependências;
  - as issues vinculadas, com aviso para valores de `issues` que não são números de issue;
  - o branch `feat/<change>`, se existir;
  - o progresso e os artefatos com as suas dependências (`tasks ⇐ specs, design`);
  - a revisão, com as perguntas abertas;
  - as tarefas, com as seções concluídas recolhidas.

  Uma linha de artefato com arquivo abre esse arquivo em Docs.
- **Docs**: os arquivos de planejamento da change, na ordem do fluxo: INTENT.md, proposal.md, as specs, design.md, tasks.md e REVIEW.md. O arquivo aberto aparece renderizado, cortado em 90 000 caracteres.
  - `e` abre o arquivo no Helix.
  - `i` abre a edição rápida, que grava com Enter e mantém o fim de linha do arquivo. Se o arquivo mudou no disco durante a edição, a gravação é recusada e aparecem `sobrescrever`, `recarregar` e `cancelar`.
  - Enquanto a edição está aberta, trocar de aba, sub-aba, change ou arquivo é recusado.
  - Uma edição gravada pelo painel, ou feita no Helix e salva com outro texto, faz aparecer `reconciliar` (`s`). Essa ação pede ao Claude a skill `openspec-update-change`, citando os arquivos editados.
- **Deps**: o que cada change espera (`⇐`, arquivada, em andamento ou não encontrada) e o que ela bloqueia (`⇒`), a ordem sugerida com aviso de ciclo, as capabilities tocadas por mais de uma change e o grafo de artefatos da change escolhida.
- **Issues**: as issues abertas do GitHub, descritas na seção Issues abaixo.

As ações sobre a change escolhida, em Changes e Detalhe:
- `x` pede a skill `openspec-apply-change`. Com uma dependência pendente, pede dois toques.
- `v` pede a revisão `ec-studio:review`.
- `y` roda `openspec validate` e mostra a primeira falha.
- `z` pede, em dois toques, a skill `openspec-archive-change`.
- `b` troca para o branch `feat/<change>`, criando-o a partir do atual quando não existe. Se o git recusar a troca por mudanças locais, o painel avisa e fica onde está.

Os pedidos ao Claude vão como pedido seu. O vínculo com as issues vem do campo `issues` do frontmatter do INTENT.md, em lista inline (`issues: [12, 15]`) ou em lista YAML. Sem OpenSpec na pasta, a aba diz o que falta:
- o CLI ausente, com o comando de instalação;
- `openspec list` com erro, com a primeira linha e a sugestão de `openspec doctor`;
- a pasta sem OpenSpec, com `openspec init`.

A sub-aba Issues continua acessível nesses casos.

## Sub-aba Issues

A sub-aba Issues, na aba Specs, lista as issues abertas do repositório do projeto no GitHub, da atualizada por último para a mais antiga, até 100. Com mais de 100, ela avisa que a lista está cortada.

**Requisitos.** Tudo passa pelo CLI `gh`, com o login que você já tem: o painel não pede nem guarda token. O repositório é o que o `gh` associa à pasta, o do `gh repo set-default` ou, sem ele, o do remoto `origin`. Só repositórios do `github.com` são suportados.

**Estados.** Quando as issues não podem ser lidas, a sub-aba diz a causa e o que fazer:
- `gh` não encontrado;
- `gh` sem login, com a sugestão de `gh auth login`;
- pasta sem repositório no GitHub, com a URL do remoto;
- issues desativadas no repositório;
- falha de rede ou de API, com a primeira linha do erro e `r` para tentar de novo. A lista anterior continua à mostra.

As outras sub-abas continuam funcionando em todos esses casos.

**Quando lê.** A lista é lida:
- na primeira vez que a sub-aba abre na sessão;
- no `r` com ela à mostra;
- depois de cada ação que escreve no GitHub;
- a cada 60 segundos enquanto ela está à mostra.

Escondida, ela não consulta o GitHub.

**Vínculo pelo INTENT.md.** Uma change, ativa ou arquivada, cita as suas issues no campo `issues` do frontmatter do INTENT.md (`issues: [12, 15]`). Cada linha de issue mostra quem a cita:
- `⇐ add-export` para uma change ativa;
- `⇐ add-export (arquivada)` quando só changes arquivadas a citam;
- um aviso âmbar, `2 changes: a, b`, quando mais de uma change ativa cita a mesma issue.

Na sub-aba Changes cada change mostra os números das suas issues. O Detalhe lista as issues com título e estado (aberta, fechada ou não encontrada): tocar numa aberta leva a ela em Issues, e tocar numa fechada a abre no navegador.

**Teclas e botões**, na issue do cursor. Embaixo dela (da primeira, antes de o cursor entrar na lista) aparece uma linha de botões com as mesmas ações (`ler`, `nova change`, `ir à change`, `comentar`, `navegador` e, quando cabe, `fechar`), cada um com a sua tecla. Os botões servem ao clique: `j`/`k` continuam andando de issue em issue.
- `e` lê a issue no Helix: o título, o corpo e os comentários vão para um Markdown da sessão (`$XDG_RUNTIME_DIR/claude-mods/<sessão>/issues/issue-<n>.md`), aberto como os demais arquivos.
- `n` põe no prompt, sem enviar, o pedido da skill `openspec-propose` para criar uma change a partir da issue. O título e o corpo da issue vão num bloco rotulado como dado escrito por terceiros, e você revisa e envia. Numa issue que já tem change ativa, ou com um rascunho no prompt, pede dois toques.
- `o` abre a issue no navegador ou, sem issue no cursor, a lista de issues do repositório.
- `c` abre o campo do comentário. Enter guarda o texto e não publica: o rótulo vira `publicar? c de novo`, e só o `c` seguinte publica. Outra tecla desiste sem perder o texto. Se a publicação falhar, o texto fica guardado.
- `x` fecha, em dois toques, uma issue cujas changes estão todas arquivadas. O fechamento comenta na issue o nome da change: "Resolvida pela change OpenSpec `<change>` (arquivada)". Uma issue atualizada depois do arquivamento não oferece `x`. Uma que outra pessoa já fechou é pulada, e uma que falhou continua na lista com o erro.
- `f` filtra por título ou número.
- `l` vai à change ativa vinculada, no Detalhe.

**Aviso.** Quando uma change com issues abertas é arquivada durante a sessão, inclusive pelo chat com a aba escondida, a faixa acima do prompt mostra uma vez `#12 pronta para fechar · Issues`. O clique leva à sub-aba Issues, e nada é fechado sozinho.

## Aba Projeto

A aba resume o projeto da pasta da sessão sem depender de outro mod. Ela não lê o `project.json` de outro plugin. Ela mostra, nesta ordem:

- o nome (a raiz do git, ou a pasta fora de um repositório), a versão, o caminho e o remoto `origin`;
- a seção **git**:
  - o branch com à frente e atrás (`main ↑2`);
  - os conflitos, staged, modificados, novos e stashes, ou `✓ limpo`;
  - os 3 últimos commits, com hash, idade e assunto.

  Fora de um repositório, a seção diz "sem git nesta pasta".
- a seção **linguagens**: uma barra multicolorida e uma linha por linguagem, pela proporção de bytes dos arquivos rastreados. Ficam de fora `vendor/`, `node_modules/`, `dist/`, `build/`, `.venv/`, `third_party/`, `public/build/` e `*.min.js`.
- a seção **stack**, em chips, nesta ordem:
  - até 3 frameworks do `package.json` e o gerenciador (bun, pnpm, yarn ou npm);
  - Laravel ou Composer;
  - uv, Poetry, pyproject ou pip;
  - Cargo, Go mod, Bundler, Ansible, Docker, Nix;
  - just ou make.

A versão vem de `package.json`, `composer.json`, `pyproject.toml`, `Cargo.toml` ou `VERSION`.

A leitura acontece:
- ao iniciar a sessão;
- ao fim de cada turno;
- ao mudar de pasta;
- a cada 20 segundos;
- no `r`;
- no `/ec-projeto`.

Duas leituras não rodam ao mesmo tempo, e cada comando tem 10 segundos. Um comando que falha ou demora deixa só a sua seção sem dado. Esta aba é o único lugar com o resumo do branch e do limpo/sujo: o cabeçalho e a status line não repetem esses dados.

`/ec-projeto` pede uma leitura, espera ela terminar e imprime no chat o resumo do projeto (nome, versão, caminho, git, remoto, último commit, linguagens e stack), com o painel aberto, recolhido ou sem doca. Sem nenhum dado, imprime `Não consegui ler o projeto.`

## Workbench

O Workbench abre o ec-studio na janela inteira, com duas colunas: a lista da aba atual à esquerda e o item do cursor à direita. Abra por `.` em CODE, por `ctrl+x 6` ou por `/ec-workbench` (`/ec-wb`). O item da direita depende da aba:

- em Arquivos, o preview numerado do arquivo;
- em Diffs, o diff;
- em Specs, o detalhe da change, o documento ou a issue.

Mover o cursor (`j`, `k`) troca o item da direita. As abas, o cursor, as teclas e o estado são os mesmos da doca. Git e Projeto ficam numa coluna só.

`q`, `esc` ou `.` fecham o Workbench e devolvem a conversa, com a doca na mesma aba e no mesmo cursor. O que o Workbench abriu para seguir o cursor é desfeito ao fechar.

Com menos de 100 colunas, a lista fica em cima e o detalhe embaixo. Se o Claude Code não der a tela cheia, o Workbench se desenha no espaço que recebeu, com a linha `sem tela cheia aqui: o Workbench usa o espaço que recebeu`.

## Cores

O painel e a linha de status usam só os nomes de cor do tema do Claude Code (`claude`, `subtle`, `text`, `success`, `warning`, `error`) e três acentos: roxo para git e branch, azul para links e âmbar para avisos. Esses acentos ficam em `hooks/ui-kit.ts`.

O mod continua levando o tema do Omarchy ao Claude Code inteiro (`$.theme.set`) e confere `theme.generation` a cada 2 segundos. Isso muda o tema global, não as cores fixas do painel.

## Teclado

O teclado tem três modos:

- **NORMAL**: o teclado é do prompt. As letras vão para o texto, e o painel só ouve os `ctrl+x <dígito>`.
- **CODE**: o painel tem o teclado. As teclas soltas agem nele e não vão para o prompt; uma tecla sem ação na aba não faz nada. `esc` volta ao NORMAL.
- **INSERT**: um campo do painel tem o teclado (mensagem do commit, nova worktree, filtro, comentário). Nenhuma tecla do mapa age. Enter confirma e volta ao CODE.

O modo aparece na régua, na linha de status (`CODE · ec-studio`, `INSERT · ec-studio`; nada em NORMAL) e no arquivo `$XDG_RUNTIME_DIR/claude-mods/<sessão>/ec-studio.mode`, que outros mods leem.

O rodapé mostra só as teclas que valem ali. Em NORMAL, mostra `ctrl+x 0 entrar · ctrl+x 1-5 abas`. Em CODE, mostra as teclas da aba, depois as comuns, e `0 ajuda` na ponta.

### Pelo prompt (NORMAL)

| Tecla | Faz |
| --- | --- |
| `ctrl+x 0` | abre o painel, se fechado ou recolhido, e entra no CODE |
| `ctrl+x 1` a `ctrl+x 5` | Arquivos, Diffs, Git, Specs, Projeto. Se a aba está escondida, troca para ela e fica em NORMAL; se já está à mostra, entra no CODE |
| `ctrl+x 6` | abre ou fecha o Workbench |

### Comuns, no CODE

| Tecla | Faz |
| --- | --- |
| `j` / `k` | desce / sobe o cursor (`❯`), dando a volta nas pontas |
| `l` | aciona a linha do cursor (`Enter` também: o foco acompanha o cursor) |
| `h` | volta um nível |
| `g` | vai à primeira linha; na primeira, vai à última |
| `1`–`5` | Arquivos, Diffs, Git, Specs, Projeto |
| `[` / `]` | sub-aba anterior / seguinte da aba Specs |
| `0` | abre e fecha a ajuda, no lugar da aba |
| `-` | recolhe o painel |
| `r` | atualiza |
| `.` | abre ou fecha o Workbench |
| `q` | sai do Workbench (como `esc`) |

### Arquivos e Diffs

| Tecla | Faz |
| --- | --- |
| `f` | filtro: na pasta atual (Arquivos) ou pelo caminho (Diffs) |
| `e` | abre no Helix o arquivo do cursor |
| `y` ou `@` | põe `@<caminho>` no prompt, sem enviar |

### Git

| Tecla | Faz |
| --- | --- |
| `a` / `u` | stage / unstage de tudo |
| `i` | campo da mensagem do commit |
| `m` | gera a mensagem a partir do diff em stage |
| `c` | commit |
| `s` | push |
| `t` | fetch |
| `p` | pull |
| `w` | stash |
| `n` | novo branch; com o cursor na seção Worktrees, nova worktree |
| `b` | troca de branch |
| `v` | merge ou rebase |
| `d` | deleta o branch (dois toques) |
| `x` | descarta (dois toques) |
| `o` | continua a operação interrompida |
| `z` | aborta a operação interrompida, ou remove a worktree do cursor (dois toques) |
| `e` | Helix |
| `y` ou `@` | põe o arquivo no prompt |

Para renomear o branch atual, use a ação `renomear` na linha dele (`l` ou clique).

### Specs

| Tecla | Faz |
| --- | --- |
| `x` | executa a change |
| `v` | revisa |
| `y` | valida |
| `z` | arquiva (dois toques) |
| `b` | branch da change |
| `n` | nova change |
| `s` | reconcilia |
| `f` | filtro |
| `e` | Helix |
| `i` | edita |

Na sub-aba Issues:

| Tecla | Faz |
| --- | --- |
| `e` | lê a issue e os comentários no Helix |
| `n` | põe no prompt o pedido de change a partir da issue, sem enviar |
| `o` | abre a issue no navegador |
| `c` | comenta |
| `x` | fecha a issue (dois toques) |
| `f` | filtro |
| `l` | abre a change vinculada |

### Dois toques

As ações destrutivas, ou que escrevem fora da máquina, pedem a mesma tecla duas vezes. O primeiro toque troca o rótulo para `<ação>? <tecla> de novo`. Qualquer outra tecla, ou 5 segundos sem toque, cancela.

## Atalhos

O `keybindings.example.json` liga os sete acordes `ctrl+x 0` a `ctrl+x 6`. Cada um usa uma ação do Claude Code que só tem efeito em janelas próprias dele, como o diff nativo. Por isso, com uma dessas janelas aberta, a tecla volta ao papel original. `scripts/check-docs.mts` confere que o exemplo e este README batem com o `hooks/tabs.ts`.
