# ec-studio

[![Vídeo de lançamento do ec-studio](media/lancamento/poster.png)](https://github.com/eusener/ec-studio-claude/releases/tag/ec-studio-v0.5.0)

Vídeo de lançamento (45 s): [assistir ou baixar o MP4](https://github.com/eusener/ec-studio-claude/releases/download/ec-studio-v0.5.0/ec-studio-lancamento.mp4), anexado à [release 0.5.0](https://github.com/eusener/ec-studio-claude/releases/tag/ec-studio-v0.5.0).

Um mod do Claude Code, em `mods/ec-studio/`: painel lateral com arquivos, diffs, git e worktrees, OpenSpec ligado às issues do GitHub, e projeto, com Workbench em tela cheia. Substitui o `ec-ide` e o `ec-spec`. O que ele faz está em [mods/ec-studio/README.md](mods/ec-studio/README.md).

## Credencial git

O repositório é privado. A máquina precisa de uma credencial git para o github.com:

```
gh auth login
gh auth setup-git
```

Uma chave SSH também serve. A sub-aba Issues usa o mesmo `gh` logado.

## Instalar

Pelo shell:

```
claude plugin marketplace add eusener/ec-studio-claude
claude plugin install ec-studio@ec-studio
```

No prompt de uma sessão, é o mesmo com `/plugin`. Escolha o escopo `user` para valer em todos os projetos.

Os atalhos `ctrl+x 0` a `7` vêm do script, que os junta ao `~/.claude/keybindings.json` sem apagar os que já estão lá. Se uma tecla já faz outra coisa, o script avisa e mantém a sua. Antes de gravar, ele guarda uma cópia `keybindings.json.<data-hora>.bak`; sem nada a mudar, não grava.

Quem já usava o ec-studio tinha o Workbench em `ctrl+x 6`, que agora é da aba Testes. O script migra: com `ctrl+x 7` livre, liga `ctrl+x 6` à aba Testes e `ctrl+x 7` ao Workbench, e diz o que mudou. Se `ctrl+x 7` ainda for o atalho antigo do ec-spec, rode com `--prune`.

```
scripts/install-keybindings.sh
```

## Migrar do ec-ide e do ec-spec

```
scripts/update.sh --migrate
```

O script segue esta ordem, conferindo o estado antes de cada passo. Rodar de novo não muda nada.

1. Adiciona o marketplace `eusener/ec-studio-claude` e instala o `ec-studio@ec-studio`. Se falhar, ele para aqui, e os mods antigos e os atalhos ficam como estavam.
2. Desinstala o `ec-ide@ec-ide` e o `ec-spec@ec-spec` e remove os dois marketplaces.
3. Tira os atalhos que eram só dos mods antigos (o `ctrl+x 7`, `8` e `9` deles), migra o `ctrl+x 6` do Workbench e junta os do ec-studio (`ctrl+x 0` a `7`), numa gravação só, com `install-keybindings.sh --prune --yes`. Um atalho antigo que você mudou para outra ação fica, com aviso.

Depois da migração, troque as referências `ec-spec:*` por `ec-studio:*` nos seus prompts, CLAUDE.md e configurações: as skills agora são `ec-studio:intent` e `ec-studio:review`, e o agente é `ec-studio:goldfish`.

Enquanto o ec-ide ou o ec-spec seguem instalados ao lado do ec-studio, a sessão mostra um aviso uma vez. Ele diz que os mesmos acordes abrem os dois painéis e que as extensões das skills `openspec-*` saem duplicadas.

Para podar os atalhos sem migrar:

```
scripts/install-keybindings.sh --prune
```

## Voltar aos mods antigos

```
claude plugin uninstall ec-studio@ec-studio
claude plugin marketplace remove ec-studio
claude plugin marketplace add eusener/ec-ide
claude plugin install ec-ide@ec-ide
claude plugin marketplace add eusener/ec-spec
claude plugin install ec-spec@ec-spec
```

Os atalhos antigos voltam da cópia que a migração guardou: copie o `keybindings.json.<data-hora>.bak` mais antigo dela por cima do `~/.claude/keybindings.json`.

## Atualizar

Em qualquer máquina com o ec-studio instalado:

```
scripts/update.sh
```

O script atualiza o marketplace e o plugin. Sem o ec-studio instalado, ele mostra os comandos para instalar.

## Publicar

Na máquina onde o mod é editado:

1. Edite o mod. Para ver ao vivo enquanto edita, abra uma sessão com `claude --plugin-dir mods/ec-studio`.
2. Publique:

   ```
   scripts/release.sh
   scripts/release.sh minor -m "feat(ec-studio): nova aba"
   ```

Regras do `scripts/release.sh [patch|minor|major] [-m "mensagem"]`:

- **Etapas.** O script valida, roda os testes e confere a documentação (`node scripts/check-docs.mts`). Depois sobe a versão em `plugin.json`, commita, cria a tag `ec-studio-v<versão>`, faz o push e atualiza a cópia instalada nesta máquina.
- **Página de release.** Por último, `scripts/forge-release.sh` cria a página da release no provedor do `origin`, pelo `gh` (GitHub), `glab` (GitLab) ou `tea` (Gitea e Forgejo), com os assuntos dos commits do mod desde a tag anterior como notas. O provedor sai do host: `github.com` e `gitlab.com` pelo nome; outro host pela variável `EC_FORGE` (`gitlab` ou `gitea`), ou pelo login que só um dos CLIs tem nele. Se não der (CLI ausente, host desconhecido, release já existente, erro do CLI), o script avisa, mostra o comando para criá-la à mão e sai com 0: a tag já está no remoto. Para criar só a página de uma tag já publicada: `scripts/forge-release.sh <tag> [<tag-anterior>]`.
- **Falha.** Se a validação, um teste ou a documentação falhar, o script para antes de mexer na versão.
- **Branch e o que entra.** Só roda no branch `main`. Publica quando há mudança não commitada em `mods/ec-studio/`, e o commit leva só essa pasta. Também publica quando o mod mudou desde a última tag.
- **Mensagem.** Sem `-m`, o commit sai como `chore(ec-studio): versão X.Y.Z`.
- **Fora do mod.** Mudanças fora de `mods/` (este README, os scripts, `openspec/`) não passam pelo release: são commit e push comuns.

Os scripts têm um teste próprio, num `HOME` temporário com um `claude` falso:

```
scripts/test-scripts.sh
```
