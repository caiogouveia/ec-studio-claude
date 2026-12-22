## 1. Conferências num lugar só

- [ ] 1.1 Criar `scripts/check.sh` com as quatro conferências do `release.sh`, na mesma ordem e com as mesmas mensagens (D1), compatível com o bash 3.2. Verificar com `/bin/bash scripts/check.sh`, que sai com 0.
- [x] 1.2 Trocar as conferências do `scripts/release.sh` por uma chamada ao `check.sh`. Verificar que, com um teste quebrado de propósito numa cópia do repositório, o `release.sh` para sem mudar o `plugin.json` e sem criar commit nem tag.
- [x] 1.3 Ajustar a checagem de dados pessoais do `scripts/test-scripts.sh` (D6). Verificar que ela passa com `GITHUB_ACTIONS=true` e que, sem a variável, ainda acusa uma fixture temporária com o nome do usuário.

## 2. Workflow

- [x] 2.1 Criar `.github/claude-code-version` com `2.1.355` (D3). Verificar que o instalador a aceita, com um `HOME` temporário, e que `claude --version` responde essa versão.
- [ ] 2.2 Criar `.github/workflows/ci.yml` com os gatilhos, a matriz, as permissões, o `concurrency` e o limite de tempo (D2, D4, D5, D7), instalando o Claude Code e chamando `/bin/bash scripts/check.sh`. Verificar com `gh workflow view` depois do push.

## 3. Documentação e prova

- [ ] 3.1 Acrescentar a seção "CI" ao `README.md`: o que roda, como reproduzir (`scripts/check.sh`), como mudar a versão do Claude Code e como ligar o Actions num fork. Citar o `check.sh` na seção Publicar. Verificar que os comandos do texto funcionam ao serem copiados.
- [ ] 3.2 Com a autorização da pessoa para o push, abrir um pull request e confirmar os dois jobs verdes, sem segredo configurado.
- [ ] 3.3 No mesmo pull request, enviar um commit com um teste quebrado e confirmar a falha com o nome do teste; enviar outro logo em seguida e confirmar o cancelamento do anterior. Remover os commits de prova antes do merge.
