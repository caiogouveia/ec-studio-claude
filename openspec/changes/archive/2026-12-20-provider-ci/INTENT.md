---
change: provider-ci
created: 2026-12-20
depends_on: [git-providers]
issues: []
---

# Intent: CI do provedor na aba Git (GitHub Actions, pipelines do GitLab, Gitea Actions)

## Pedido original

> Use a skill openspec-propose para propor uma nova change: preciso do suporte ao gitea e gitlab com funções equivalentes ao que o gh faz ,
> no caso do github seria interessante o suporte as github actions ,
>  me entreviste para clarificar as duvidas

Respostas da entrevista (2026-12-20):
- Do Actions: status da branch e do commit, log da falha, rodar de novo, disparar manualmente, acompanhar ao vivo, cancelar e histórico, artefatos, ligar e desligar workflow, e cache.
- O CI do GitLab (pipelines) e do Gitea/Forgejo (Gitea Actions) entra no mesmo nível, no limite do que cada CLI oferece.
- Lugar: uma sub-aba CI na aba Git; o status do último run também aparece no cabeçalho da aba Git.
- Secrets e variables ficam fora. Pull/merge requests ficam fora.
- A camada de provedor vem da change `git-providers`.
- Revisão (2026-12-20): onde o CLI não tem o comando, o painel usa o subcomando `api` do próprio CLI (é assim que o Gitea ganha CI pelo `tea api`); artefatos baixados ficam fora do repositório, em `~/Downloads/ci-artifacts/`; os inputs de um disparo vêm do YAML do workflow na branch; repositórios de teste nos serviços públicos (github.com, gitlab.com, gitea.com, Codeberg), criados pela pessoa.

## Problema

Para saber se o CI da branch passou, ver por que falhou, rodar de novo ou disparar um workflow, a pessoa sai do Claude Code e vai ao navegador ou ao terminal. O log da falha, que é o que o agente precisa para corrigir, não chega ao painel.

## Objetivo

Na aba Git, a pessoa vê o CI da branch atual no provedor do repositório, acompanha um run até o fim, lê o log da falha, manda esse log ao agente e age sobre os runs (rodar de novo, cancelar, disparar, artefatos, ligar e desligar workflow, cache), sem sair do painel.

## Fora de escopo

- Secrets e variables do repositório ou do projeto, e configuração de runners. (As variáveis de uma pipeline nova do GitLab, digitadas no disparo, não são variables do projeto e entram.)
- Editar arquivos de workflow ou de pipeline (isso é código, pela aba Arquivos).
- Pull/merge requests e os checks deles.
- CI de um provedor diferente do provedor do repositório (definido na `git-providers`).
- Mandar o log ao agente sem a pessoa pedir.

## Critérios de sucesso

- Com o CLI do provedor logado, a sub-aba CI mostra os runs do último commit da branch atual, com o estado de cada workflow, e o cabeçalho da aba Git mostra o resumo.
- Um run em andamento é acompanhado: quando termina, um toast diz se passou ou falhou, mesmo com o painel em outra aba.
- A pessoa abre o log do job que falhou e o manda ao agente com uma tecla, como texto de terceiros.
- Rodar de novo (tudo ou só o que falhou), cancelar, disparar com inputs, baixar artefatos, ligar e desligar workflow e apagar cache funcionam no GitHub; no GitLab e no Gitea, o que o CLI oferece, por comando ou pela `api` dele, funciona, e o que o próprio provedor não tem (ex.: ligar workflow no GitLab, cache no Gitea) aparece como indisponível, com o motivo. Se o `tea` instalado não tiver `api`, o Gitea fica todo como indisponível, com o motivo, e isso é aceito.
- Ações que mudam o CI pedem dois toques.
- O histórico mostra os últimos runs de cada workflow.

## Premissas e restrições

- Depende da `git-providers`: provedor, host e repositório vêm dela.
- O painel só lê o CI enquanto a sub-aba está visível, exceto o acompanhamento de um run em andamento disparado ou visto pela pessoa.
- Termos do GitLab: pipeline ≈ run, job ≈ job; o GitLab não tem "workflow" para ligar e desligar.
