# Tasks

## 1. Reprodução

- [x] 1.1 Reproduzir o defeito numa sessão no tmux (D1), com o ec-studio instalado de hoje:
  - Montar o projeto: `bash media/capturas/demo.sh` (cria `/tmp/ec-studio-demo/loja`).
  - Abrir o Claude Code no tmux (`tmux -L rodape new-session -d -x <largura> -y 24 -c /tmp/ec-studio-demo/loja 'claude --settings <settings>'`, com o mesmo `settings.json` das capturas do vídeo), nas larguras 160 e 120 (painel de 71 e de 53 colunas), aceitar a confiança na pasta e esperar o painel.
  - Casos, cada um com `tmux capture-pane -p` em `$CLAUDE_JOB_DIR/tmp/rodape/antes-<largura>-<caso>.txt`:
    - CODE: `ctrl+x 0`, `ctrl+x 3` (Git) e `j` 70 vezes (a aba rola junto com o cursor);
    - NORMAL: `Escape`;
    - Workbench: `ctrl+x 6` a partir do NORMAL (só assim ele ganha a tela cheia) e `j` 70 vezes.
  - Em cada caso, uma segunda captura noutra posição da rolagem (`k` 7 vezes).
  - Critério (D3): a régua só tem `─`; a linha de teclas está limpa quando, em NORMAL, é exatamente `ctrl+x 0 entrar · ctrl+x 1-5 abas` e, em CODE e no Workbench, cada grupo separado por dois ou mais espaços é uma tecla só (`x: rótulo`, sem outro `:`). Também não pode ter hash nem trecho de mensagem de commit do demo.
  - Anotar em que casos o defeito aparece. Se aparecer em algum, seguir: a correção vale para todos. Se não aparecer em nenhum, parar e levar ao usuário.
  - Resultado: reproduzido nos seis casos (duas larguras × CODE, NORMAL e Workbench). A régua sai limpa; os restos aparecem na linha de teclas, nos vãos entre as teclas (`c: commit6 m: mensagemáss: pushnva: stage tudo`) e depois da última (`ctrl+x 1-5 abasr`). Detalhes em `VERIFY.md`.

## 2. Correção

- [x] 2.1 Escrever o teste de D3 em `mods/ec-studio/tests/pane.test.tsx` e conferir com `claude plugin test mods/ec-studio` que ele falha no código de hoje porque o nó `footer-clear` não existe (e não por outro erro).
- [x] 2.2 Acrescentar a camada `footer-clear` de D2 no `Box` absoluto do rodapé em `mods/ec-studio/hooks/register.tsx`. Verificar com `claude plugin test mods/ec-studio`: o teste de 2.1 passa e os outros continuam passando.
- [x] 2.3 Repetir os casos de 1.1 com o mod da pasta (`claude --plugin-dir mods/ec-studio` no lugar de `claude`), gravando `depois-<largura>-<modo>.txt`. Critério, em cada caso e nas duas posições da rolagem: o mesmo de 1.1 (régua só com `─`, linha de teclas limpa, sem hash nem mensagem de commit), e as teclas respondem (em CODE, `0` troca a ponta para `0 fechar` e de volta, e `k` move o cursor para cima). Se a linha não ficar limpa, seguir os planos B de D2, na ordem, repetindo esta tarefa a cada um. Também abrir a ajuda (`0`) com a aba rolada e conferir que o rodapé continua lá. Resultado: os 12 casos limpos; a primeira forma da camada apagava o rodapé da ajuda, e a forma final (D2) não (detalhes em `VERIFY.md`).
- [x] 2.4 Depois da última edição de código, rodar de novo `claude plugin test mods/ec-studio` e `claude plugin validate mods/ec-studio`. Os dois passam.

## 3. Documentação e publicação

- [x] 3.1 Rodar `node scripts/check-docs.mts`. O README do mod não muda, porque o rodapé diz o mesmo. Se ele falhar por algo desta change, corrigir; se falhar por outra coisa, parar e levar ao usuário.
- [x] 3.2 Mostrar ao usuário as capturas de antes e depois e pedir a confirmação para publicar. Com ela, `scripts/release.sh patch -m "fix(ec-studio): rodapé do painel sem restos da aba"` (o script valida, testa, sobe a versão no `plugin.json`, commita, cria a tag e faz o push). Verificar com `claude plugin list` que a versão instalada é a nova e com `git ls-remote --tags origin` que a tag está no remoto.
