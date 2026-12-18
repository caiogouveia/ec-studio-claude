---
change: port-ec-studio-claude-code
created: 2026-12-18
depends_on: []
---

# Intent: ec-studio para o Claude Code, com issues do GitHub na aba Specs

## Pedido original

> crie uma versão do @ec-studio para o claude code , na parte das specs link com as issues abertas do projeto no github , me entreviste para clarificar as duvidas

Respostas da entrevista (2026-12-18):

> - Onde mora: `ec-studio-claude/` em `/home/eusener/Projects/claude-mods/`.
> - Relação com `ec-ide` e `ec-spec`: substitui os dois.
> - "Link com as issues": recurso na aba Specs. A aba lista as issues abertas do repositório, mostra qual change está vinculada a cada uma e deixa criar uma change a partir de uma issue.
> - Escopo da primeira versão: paridade total com o ec-studio do OpenCode.
> - Vínculo change ↔ issue: um campo no INTENT.md.
> - Ações sobre issues: criar change da issue, abrir no navegador, comentar na issue, fechar ao arquivar.
> - Workbench em 2 colunas: investigar no design o que a API de mods do Claude Code permite e escolher; se nada servir, preview e diff ficam dentro da coluna.
> - Nome: plugin `ec-studio` (`ec-studio@ec-studio`), repositório `eusener/ec-studio-claude`.

Respostas da revisão elephant-goldfish (2026-12-18):

> - Criar change de uma issue: o painel põe o pedido no prompt, e a pessoa revisa e envia.
> - Repositório privado, como `ec-ide` e `ec-spec`.
> - Aviso de obsolescência nos repositórios antigos: commit direto no `main`, depois do primeiro release, com confirmação na hora.

## Problema

No Claude Code, a experiência de IDE agêntica está dividida em dois mods: `ec-ide` (arquivos, diffs, worktrees, git, projeto) e `ec-spec` (OpenSpec). Cada um tem painel, atalhos `ctrl+x`, release e cópia do `ui-kit` próprios. O ec-studio do OpenCode já uniu os dois e foi além: stash, branches completas, rebase, ponte branch ↔ change, commit com IA ciente da change e Workbench. No Claude Code nada disso existe num lugar só. Além disso, nenhum dos três liga o trabalho planejado no OpenSpec às issues abertas no GitHub. Hoje é preciso cruzar à mão o que a issue pede, qual change a resolve e se ela já foi fechada.

## Objetivo

Um único mod `ec-studio` para o Claude Code, com paridade de recursos com o ec-studio do OpenCode, que substitui `ec-ide` e `ec-spec`. A aba Specs mostra as issues abertas do projeto no GitHub, vinculadas às changes do OpenSpec.

## Fora de escopo

- Mudar o plugin ec-studio do OpenCode (`opencode/ec-studio`): ele é só a referência.
- Outros forges além do GitHub (GitLab, Gitea) e issues de repositórios que não sejam o `origin` do projeto aberto.
- Criar, editar ou rotular issues no GitHub pelo painel, além das ações combinadas: criar change, abrir no navegador, comentar, fechar ao arquivar.
- Pull requests no painel.
- Apagar ou arquivar os repositórios `ec-ide` e `ec-spec` no GitHub nesta change. Aqui só entram o aviso de obsolescência e o caminho de migração.

## Critérios de sucesso

- `claude plugin install ec-studio --marketplace eusener/ec-studio-claude` instala um mod que funciona sozinho, sem `ec-ide` nem `ec-spec`.
- Cada recurso do ec-studio do OpenCode tem equivalente no mod, ou fica registrado no design por que foi adaptado ou deixado de fora (caso do Workbench).
- Com `gh` autenticado num repositório do GitHub, a aba Specs lista as issues abertas e mostra a change vinculada a cada uma, quando houver. Dali dá para:
  - criar uma change a partir de uma issue, já com o vínculo gravado no INTENT.md;
  - abrir a issue no navegador;
  - comentar na issue;
  - fechar, com confirmação, as issues cujas changes vinculadas foram arquivadas. Isso vale para arquivamentos feitos pelo painel, pelo chat ou em outra máquina, porque o painel lê as changes arquivadas do disco.
- Sem `gh`, sem login ou fora do GitHub, a aba Specs continua funcionando e diz por que as issues não aparecem e o que fazer.
- Quem usa `ec-ide` e/ou `ec-spec` tem um caminho documentado para migrar (desinstalar, atalhos, skills), sem painéis duplicados.
- As skills `intent` e `review` e o agente goldfish passam a sair do `ec-studio`, e o INTENT.md aceita o vínculo com issues.

## Premissas e restrições

- O `gh` CLI é a única via de acesso ao GitHub, com o login que o usuário já tem. Nada de token próprio do mod.
- O repositório das issues é o que o `gh` associa à pasta: o `gh repo set-default` ou, sem ele, o `origin`. Só o `github.com`; GitHub Enterprise fica fora.
- Uma change pode resolver várias issues. O esperado é uma issue por change ativa, mas o vínculo duplicado não é bloqueado: o painel só avisa.
- Ações que escrevem no GitHub (comentar, fechar) pedem confirmação de dois toques, como as ações destrutivas dos mods atuais.
- O mod segue as convenções dos mods atuais: teclado modal NORMAL/CODE/INSERT, cores do `ui-kit`, textos em pt-BR, prefixo `ec-` (o Claude Code reserva `claude-`), e `release.sh`/marketplace no mesmo formato.
- O repositório `eusener/ec-studio-claude` ainda não existe no GitHub nem tem git local. Criar os dois faz parte da implementação. Ele é privado, como os atuais: quem instala precisa de credencial git do GitHub (`gh auth setup-git`).
- O corpo de uma issue pode ter sido escrito por terceiros. Ele nunca vira pedido ao Claude sem a pessoa ver e enviar.
- A paridade toma como referência estes commits: `ec-ide` em `307f2b2` (0.8.2), `ec-spec` em `19e2dcb` (0.7.1) e `opencode/ec-studio` em `3ad388a`.
