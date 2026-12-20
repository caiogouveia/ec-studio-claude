---
change: git-providers
created: 2026-12-20
depends_on: []
issues: []
---

# Intent: issues e release no GitLab, no Gitea e no Forgejo, além do GitHub

## Pedido original

> Use a skill openspec-propose para propor uma nova change: preciso do suporte ao gitea e gitlab com funções equivalentes ao que o gh faz ,
> no caso do github seria interessante o suporte as github actions ,
>  me entreviste para clarificar as duvidas

Respostas da entrevista (2026-12-20):
- Provedores: GitLab.com, GitLab próprio, Gitea e Forgejo.
- Acesso: pelo CLI de cada provedor (`glab`, `tea`), com o login que a pessoa já fez, como hoje com o `gh`. O painel não guarda token.
- Repositório com remotos em mais de um provedor: um provedor por vez, detectado pelo `origin` ou pelo remoto que a pessoa escolher, com a escolha guardada por projeto.
- Host próprio: reconhecido pelos logins que a pessoa já tem no `glab` e no `tea`; um host desconhecido pede a escolha do tipo uma vez, guardada por projeto.
- Entram, além de issues, rótulos e clone: as issues dos problemas do manual (com rótulos de urgência), o vínculo change ↔ issue (campo `issues` do INTENT.md, fechar com comentário ao arquivar) e a página de release no provedor pelo `scripts/release.sh`.
- Pull/merge requests ficam fora. O CI (GitHub Actions, pipelines do GitLab, Gitea Actions) é a change `provider-ci`, que depende desta.
- Revisão (2026-12-20): repositórios de teste nos serviços públicos (gitlab.com, gitea.com, Codeberg), criados pela pessoa; GitLab próprio só se houver. Onde o CLI não tem o comando, o painel usa o subcomando `api` do próprio CLI, com o login dele.

## Problema

Tudo o que o painel faz com o provedor passa pelo `gh` e só vale para `github.com`. Num repositório do GitLab, do Gitea ou do Forgejo, a sub-aba Issues diz que só o GitHub é suportado: a pessoa perde a lista de issues, a criação de issue a partir de change ou de problema do manual, o vínculo das changes com issues e o aviso de issue pronta para fechar.

## Objetivo

Num repositório do GitLab (nuvem ou próprio), do Gitea ou do Forgejo, a sub-aba Issues e tudo o que depende dela funcionam como no GitHub, pelo CLI do provedor, e o `release.sh` publica a página de release no provedor do repositório.

## Fora de escopo

- CI de qualquer provedor (change `provider-ci`).
- Pull requests e merge requests.
- Mostrar issues de mais de um provedor ao mesmo tempo.
- Acesso por API HTTP com token guardado pelo painel.
- GitHub Enterprise (o `gh` num host próprio): um host próprio só pode ser GitLab ou Gitea/Forgejo.
- Instalar ou configurar o `glab` e o `tea` pela pessoa.
- Mudar o clone: URLs de qualquer provedor já vão pelo `git clone`; o nome curto `dono/repo` continua sendo do GitHub.

## Critérios de sucesso

- Num repositório do gitlab.com, de um Gitea e de um Forgejo (e de um GitLab próprio, quando houver um para conferir), com o CLI logado, a sub-aba Issues lista as issues abertas agrupadas por urgência, abre, comenta, cria e fecha issues como no GitHub.
- As issues dos problemas do manual saem no provedor do repositório, com os rótulos `manual-tecnico` e de urgência, e sem duplicar.
- Uma change com `issues: [n]` aparece ligada à issue n do provedor e, arquivada, oferece fechá-la com o comentário do nome da change.
- Com dois remotos de provedores diferentes, a pessoa escolhe qual manda nas issues, e a escolha sobrevive ao reinício.
- Um host próprio desconhecido pede o tipo uma vez; um host em que a pessoa já fez login no `glab` ou no `tea` é reconhecido sem perguntar.
- O `release.sh` cria a página de release no GitHub, no GitLab ou no Gitea/Forgejo; sem o CLI, avisa e termina com a tag publicada.
- Nada muda para quem usa só o GitHub.

## Premissas e restrições

- O Forgejo é atendido pelo `tea`, que fala a API compatível com a do Gitea.
- O que um CLI não oferece como comando é feito pelo `api` do próprio CLI; só o que nem isso alcança fica indisponível, com aviso. O painel nunca usa token próprio.
- O nome da capability `github-issues` fica como está, para não perder o histórico; o texto dos requisitos passa a falar do provedor.
