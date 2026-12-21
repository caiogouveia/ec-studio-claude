---
change: security-alerts
created: 2026-12-20
depends_on: []
issues: []
---

# Intent: sub-aba Segurança na aba Git, com os alertas do GitHub e a change de correção

## Pedido original

> Use a skill openspec-propose para propor uma nova change: adicione mais uma sub aba dentro de 3 Git -> Segurança: liste os problemas do dependa bot e uma função de criar a change para correçao, use um agente especialista em segurança de codigo para a funçao , me entreviste para clarificar as duvidas

Respostas da entrevista (2026-12-20):
- Fontes: os três tipos de alerta do GitHub: Dependabot, code scanning e secret scanning.
- Agrupamento da change de correção: Dependabot por pacote; code scanning por regra; secret scanning por tipo de segredo, com foco em revogar, rotacionar e tirar do código.
- Agente: um agente novo do plugin, especialista em segurança de código, analisa os alertas antes da proposta (se o código usa o trecho vulnerável, a versão segura, quebras do upgrade, alternativas), e o resultado alimenta a `openspec-propose`.
- Disparo: a ação põe o pedido no prompt, sem enviar, como o `n` das issues; os dados dos alertas vão num bloco rotulado como escrito por terceiros.
- Ações além de listar e criar a change: detalhe do alerta, vínculo do alerta com a change pelo INTENT.md e abrir no navegador.
- O valor de um segredo exposto nunca é lido, exibido nem mandado ao agente.
- Aviso: só um resumo por severidade ao lado do rótulo da sub-aba, sem toast.

## Problema

Os alertas de segurança do repositório (dependências vulneráveis, achados do code scanning, segredos expostos) só aparecem no site do GitHub ou no aviso do `git push`. Para corrigi-los, a pessoa sai do Claude Code, lê o alerta, avalia o risco no código e escreve a change à mão. Hoje mesmo, dois alertas do Dependabot sobre o `vitest` só foram notados pelo aviso do push.

## Objetivo

Na aba Git, a pessoa vê os alertas de segurança abertos do repositório e, de um grupo de alertas, põe no prompt o pedido que manda um agente especialista analisar o risco no código e propor a change de correção, que fica ligada aos alertas.

## Fora de escopo

- Corrigir os alertas sozinho, abrir pull request ou enviar o pedido ao agente sem a pessoa revisar.
- Dispensar (dismiss) ou reabrir alertas no GitHub.
- Ler, mostrar ou mandar ao agente o valor de um segredo exposto.
- Alertas de segurança do GitLab e do Gitea/Forgejo.
- Configurar o Dependabot, o code scanning ou o secret scanning no repositório.
- Toast ou aviso fora da aba Git quando aparece alerta novo.

## Critérios de sucesso

- A aba Git tem a sub-aba Segurança, depois de Status e CI, com os alertas abertos do Dependabot, do code scanning e do secret scanning, por severidade.
- O rótulo da sub-aba mostra a contagem por severidade dos alertas abertos.
- Cada alerta tem detalhe no painel e abre no navegador.
- Num grupo (pacote, regra ou tipo de segredo), uma tecla põe no prompt, sem enviar, o pedido que roda o agente de segurança e depois a `openspec-propose`; a change criada cita os alertas no INTENT.md.
- A lista mostra a change que cita cada alerta.
- Nenhum valor de segredo passa pelo painel nem pelo prompt.
- Fora do GitHub, ou sem acesso aos alertas, a sub-aba diz a causa em vez de falhar.

## Premissas e restrições

- Os alertas vêm pelo `gh api` com o login do usuário, como o resto do painel; ler alertas exige permissão no repositório (escrita, admin ou gestor de segurança) e, num token clássico, o escopo `security_events` ou `repo`.
- O agente de segurança só lê o código: não edita nada.
- O painel não roda agentes: ele só preenche o prompt, e a sessão principal roda o agente quando a pessoa envia.
- Acréscimos de forma, decididos na revisão (2026-12-20), dentro do pedido: a sub-aba também aparece no Workbench, como as outras; o `n` pede dois toques sobre um rascunho no prompt ou num grupo que já tem change ativa, como o `n` das Issues; listas acima de 1000 alertas por tipo são cortadas com aviso.
