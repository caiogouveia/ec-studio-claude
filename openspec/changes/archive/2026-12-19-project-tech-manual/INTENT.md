---
change: project-tech-manual
created: 2026-12-18
depends_on: [port-ec-studio-claude-code]
issues: []
---

# Intent: Manual Técnico na aba Projeto

## Pedido original

> analise @manual/ e @manual-tecnico/ e integre as funcionalidades em 5 Projeto , me entreviste para clarificar as duvidas

Respostas da entrevista (2026-12-18):

> - Alcance: qualquer projeto. Generalizar o `manual.py` e a skill; o que hoje é fixo do corePlatform (raízes de domínio Laravel, repositórios backend e frontend, stack no prompt) passa a vir de uma configuração do manual.
> - Distribuição: a skill, o script, os templates e os comandos ficam dentro do plugin ec-studio. Os projetos guardam só os dados (`manual_tecnico/`).
> - A aba mostra: módulos desatualizados, código sem módulo, problemas por urgência e benchmarks.
> - Ações: misto. O que é mecânico e só lê (status, cobertura, validar) o painel roda sozinho; regenerar o índice roda com dois toques; o que precisa de julgamento ou subagentes (atualizar módulos, módulo novo, benchmark) põe o comando no prompt, sem enviar.
> - Layout: a aba Projeto ganha sub-abas Resumo (o que existe hoje) e Manual. No Workbench, o Manual usa duas colunas.
> - Projeto sem manual: a aba oferece "criar manual", que põe no prompt um pedido para o agente propor a configuração (raízes, repositórios, módulos iniciais) a partir do código.
> - Tema: o plugin traz um tema neutro (claro e escuro, sem logotipo); cada projeto pode ter o seu.
> - corePlatform: não mexer nele nesta change.

Decisões da revisão elephant-goldfish (2026-12-18), dentro do que a entrevista pediu:

- Status, cobertura e validar rodam sozinhos a cada leitura da sub-aba; por isso não há tecla `v`. Os cinco `/manual:*` viram modos de uma skill só, `/ec-studio:manual-tecnico`, e o modo `status` continua para quem está no chat.
- `criar` para na configuração (`config.json`, `modulos.json`, assets); as páginas de cada módulo vêm depois, por `u` ou `n`, com o custo à vista.
- Entram por segurança ou para ver o manual: `o` (abrir no navegador), padrões de segredo e limiar no `config.json`, críticos agrupados e os testes do script no release.

## Problema

O Manual Técnico (um manual HTML por módulo, com fluxos, análise crítica, problemas por urgência e benchmarks, mantido por subagentes e por um script determinístico) existe só no corePlatform, como uma cópia da skill e de cinco comandos no `.claude/` dele, presa a Laravel, a dois repositórios e a um tema. Saber se o manual está desatualizado, que código ficou sem módulo ou quantos problemas críticos há exige rodar comandos e ler a saída no chat. Nenhum outro projeto pode ter o mesmo manual sem copiar e adaptar tudo à mão.

## Objetivo

Qualquer projeto aberto no ec-studio pode ter e manter um Manual Técnico, e a aba Projeto mostra o estado dele e leva às ações de manutenção.

## Fora de escopo

- Alterar o corePlatform: a cópia em `.claude/`, os dados em `manual_tecnico/` e o tema OceanBlue dele ficam como estão.
- Mudar o formato do manual: as 8 seções da página de módulo, o formato dos resumos, o `modulos.json`, os metadados `manual:*` dos benchmarks e a estrutura do `index.html` continuam os mesmos. Os assets (`style.css`, `diagramas.js`, logotipo) são tema, não formato: os neutros só vão para manuais novos.
- Rodar subagentes a partir do painel sem a pessoa enviar o pedido.
- Publicar o manual (servidor, GitHub Pages).
- Verificação visual automática dos diagramas Mermaid pelo painel.

## Critérios de sucesso

- A skill e o script do manual vêm no plugin ec-studio, e funcionam num projeto qualquer com a configuração do manual.
- Um manual existente no formato do corePlatform, sem a configuração nova, continua sendo lido e mantido pelo plugin sem mudar nenhum arquivo dele.
- A aba Projeto tem as sub-abas Resumo e Manual; o Resumo é o que a aba mostra hoje.
- A sub-aba Manual mostra os módulos desatualizados, o código sem módulo, os problemas por urgência e os benchmarks, lidos sem nenhuma ação da pessoa.
- Status, cobertura e validação rodam pelo painel; regenerar o índice pede dois toques; atualizar, módulo novo, benchmark e criar manual põem o pedido no prompt e nunca enviam.
- Num projeto sem manual, a sub-aba diz isso e oferece criar um.
- Um manual novo nasce com o tema neutro, e um projeto pode trocar o tema.
- O manual nunca leva segredos: a validação continua varrendo-os.
- As teclas novas estão no mapa, no README e no `check-docs`, sem colidir.
- Os testes do mod passam, com casos novos para a sub-aba e para o script.

## Premissas e restrições

- Depende da change `port-ec-studio-claude-code`, que cria a aba Projeto (capability `project-overview`).
- O script precisa de `python3` (só a biblioteca padrão, como hoje). Sem `python3`, a sub-aba Manual diz isso e o resto da aba segue.
- O manual continua lendo só código: nenhuma ação do manual roda migrations, seeders, testes ou comandos que mexem em banco.
- `manual/` e `manual-tecnico/`, hoje soltos na raiz deste repositório, são a fonte desta change; depois da integração, deixam a raiz.
- Cada módulo custa um subagente longo (por volta de 250 mil tokens e 15 minutos): a sub-aba deixa claro o custo antes de pôr um pedido de atualização no prompt.
