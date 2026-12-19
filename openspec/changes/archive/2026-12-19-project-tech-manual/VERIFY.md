# Verificação: project-tech-manual

## Verificação automática (6.2)

Em 2026-12-19:

| Verificação | Resultado |
|---|---|
| `claude plugin validate mods/ec-studio` | passou. Avisos: o ícone e a linha de instalação do README, de sempre, e quatro erros de tipo em `tests/git-more.test.tsx` que já existiam antes desta change |
| `claude plugin test mods/ec-studio` | 233 passaram, 0 falharam (19 novos em `tests/manual.test.tsx`) |
| `scripts/test-scripts.sh` | passou; a seção nova roda os 35 testes do `manual.py` (`Ran 35 tests`) |
| `node scripts/check-docs.mts` | `docs match tabs.ts (7 chords, 37 keys)`; a seção "Aba Projeto" do README agora precisa citar as teclas do Manual, a skill e o `python3` |
| `openspec validate project-tech-manual --strict` | válida |

A busca da 3.3 (`grep -rniE 'corePlatform|coreFrontend|OceanBlue|guard-destructive|\.claude/skills' mods/ec-studio/skills/manual-tecnico --exclude-dir=tests`) acha só o comentário e o nome de `PADRAO_COREPLATFORM` no `manual.py` e o template legado em `assets/legado/` (desvio anotado no `design.md`). O teste `SkillGenerica.test_sem_texto_do_coreplatform` faz a mesma busca.

## Sessão real com a fixture Python (3.4)

Claude Code 2.1.352, num tmux de 200 × 50, com o mod carregado por `claude --plugin-dir mods/ec-studio` e o `ec-studio@ec-studio` instalado desligado (`--settings`). Os repositórios eram temporários: `$CLAUDE_JOB_DIR/tmp/v34/a/py`, montado pela fixture `py` dos testes, e `v34/novo`, o mesmo código sem `manual_tecnico/`. Um `xdg-open` falso no PATH só registrava o pedido.

| Cenário | Passos | Visto | Resultado |
|---|---|---|---|
| Sub-aba Manual | `ctrl+x 5`, `]` | `0 críticos · 1 alta · 0 média · 0 baixa`; `01 API · 0 alterados · 1A`, `02 Jobs`; `src/app · 3 arquivos` em Sem módulo; três erros de página ou resumo ausente na Validação (a fixture não tem páginas) | passou |
| Detalhe do cursor | `j` até `src/app` | os três arquivos sem módulo embaixo da linha | passou |
| Atualizar pela skill, até o disparo | cursor no 01, `u`, Enter | o prompt recebeu `/ec-studio:manual-tecnico atualizar 01`, sem envio; enviado, o agente rodou `status`, `status 01 --detalhe` e `prompt 01` e disparou o subagente `Manual: módulo 01`, que foi interrompido aí, como pede a tarefa | passou |
| Script do plugin | o mesmo pedido | todas as chamadas usaram `…/mods/ec-studio/skills/manual-tecnico/scripts/manual.py`, nenhuma uma cópia do projeto | passou |
| Confirmação antes de gravar | `c` na sub-aba sem manual, Enter | o prompt recebeu `/ec-studio:manual-tecnico criar`; o agente leu os 7 arquivos, propôs o `config.json` e 3 módulos com o custo (`~45 min e ~750 mil tokens`) e perguntou; `git status` vazio antes da resposta | passou |
| Criar não gera páginas | resposta `sim, pode gravar` | gravou `config.json`, `modulos.json`, `consolidado.html`, os 5 arquivos do tema e o `index.html`; nenhuma chamada a `Agent`; validação com 0 erros e 3 avisos (`ainda não analisado`); disse que `atualizar todos` gera as páginas (~45 min, ~750 mil tokens). No fim do turno a sub-aba releu e mostrou os 3 módulos como `ainda não analisado` | passou |
| `o` e `i` | `ctrl+x 0`, `o`; `i`, `i` | `xdg-open /…/v34/novo/manual_tecnico/index.html`; o `index.html` foi regenerado (o horário dele mudou) | passou |

O cenário pede 6 módulos; o projeto de teste tem 3 pastas, e o agente propôs 3. O custo de 6 (`~90 min, ~1,5 milhão de tokens`) está no teste de `costOf` e no `criar.md`.

Duas coisas vistas na sessão viraram mudanças:
- o manual da fixture não tinha `assets/`, e o agente copiou o tema de `assets/novo/` sozinho antes de o subagente precisar do template. O modo `atualizar` ganhou o passo 0, que manda fazer isso;
- o índice de um manual sem nenhum módulo analisado dizia `módulos analisados em ?`. Agora diz `nenhum módulo analisado ainda`, só nos manuais com `config.json`.

### Manual novo abre sem internet (3.1)

O `index.html` do manual criado acima foi aberto no Chromium sem rede (`--headless --proxy-server=127.0.0.1:9`, por `file://`). A página apareceu inteira com o tema neutro claro: barra do topo, navegação, os cartões de contagem e os avisos. A busca por `src=`/`href=` externos, `url(http` e `@import` no manual criado acha só o script do Mermaid, que é a exceção do cenário.

## corePlatform, só leitura (6.3)

O corePlatform (`~/Projects/core/corePlatform`, HEAD `a635c52d`) não foi alterado: `git status --porcelain` igual antes e depois (só o `.lerd.yaml`, que já estava lá).

| Comparação | Como | Resultado |
|---|---|---|
| `status`, `status --detalhe`, `cobertura`, `cobertura --detalhe`, `validar` | a cópia dele (`.claude/skills/manual-tecnico/scripts/manual.py`) rodando na raiz dele, contra o script do plugin com `--raiz` rodando em `/tmp` | as cinco saídas idênticas, inclusive o código de saída |
| `status --json`, `cobertura --json`, `painel --json` | só o script do plugin | saíram com 0. O painel tem 17 módulos, os 17 desatualizados, 24 críticos distintos, a contagem `Crítica 24, Alta 81, Média 194, Baixa 131`, 2 benchmarks, 25 arquivos sem módulo e 0 erros e 0 avisos, como o `status` e o `cobertura` da cópia |
| `indice` | dois `git clone --local` do backend e do frontend em `$CLAUDE_JOB_DIR/tmp/clones/{a,b}`; a cópia num, o plugin no outro | `index.html` idêntico. Na primeira tentativa o frontend era um link simbólico para fora do clone, e o script do plugin o recusou (o índice saiu sem o hash do frontend); com o frontend clonado ao lado, igual |
| Sub-aba Manual | Claude Code no corePlatform, `ctrl+x 5` e `]`, sem nenhuma tecla de ação | `24 críticos · 81 alta · 194 média · 131 baixa`; cinco críticos e `+19`; os módulos com os alterados e `DESATUALIZADO`; o rótulo `u: atualizar 17 módulos (~255 min, ~4,25 milhões de tokens)`. Os números batem com os do script |

Na doca de 77 colunas, as linhas longas de críticos e módulos quebram em duas, e um pedaço de linha às vezes aparece entre as teclas do rodapé (como nas outras abas com linhas longas). Não muda o que a sub-aba diz.

O manual pelo `c` num repositório de teste está na seção 3.4 acima.

## O que não foi conferido

- O texto exato com que o motor rejeita uma chamada que passa de 30 s. O mod reconhece `timed out`/`timeout`; nos testes, o tempo esgotado é um `deny` do hook com esse texto.
- O fluxo completo de `atualizar` (validar, consolidado, marcar, índice) numa sessão real: a tarefa pede só até o disparo, para não gastar um subagente inteiro.
