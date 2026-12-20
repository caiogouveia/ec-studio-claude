# Crítica: ec-studio

## Conferência do roteiro (tarefa 4.1)

Cada área do requisito "Conteúdo e mensagem", com o tempo em que aparece e o quadro de contato (uma batida por quadro) que a mostra. Os textos de tela vêm de `docs/tomadas.json`, o roteiro aprovado, e o `film.js` não escreve nenhum outro: são as 18 legendas e títulos do roteiro mais os dois comandos de instalação, todos em português (os comandos são comandos).

| Área | Tempo | Quadros (batidas) | Captura |
|---|---|---|---|
| Gancho (agente trabalhando, painel entrando) | 0,00–3,75 s | 0–7 | agente-01 |
| Git | 3,75–13,13 s | 8–27 | git, git-merge |
| Specs e Issues | 13,13–24,38 s | 28–51 | changes, detalhe, issues, issue-armada, issue-publicada |
| Projeto e Manual | 24,38–31,88 s | 52–67 | resumo, manual |
| Arquivos, Diffs e Workbench | 31,88–35,63 s | 68–75 | arquivos, diff, workbench |
| Agente e painel | 35,63–41,25 s | 76–87 | agente-01, agente-03 |
| Cartão final | 41,25–45,00 s (parado de 42,5 a 45: 2,5 s) | 88–95 | texto e comandos |

## Round 1
| hook | read | motion | variety | brand | sync | min |
|  6   |  7   |   6    |    7    |   8   |  8   |  6  |

Notas, com a evidência:
- hook 6: batidas 0–3 mostram o chat do agente inteiro (41 linhas) a 0,54×; no celular é uma textura, e só o título se lê.
- read 7: as legendas se leem no phone_p1–3; nas batidas 8, 52 e 72 o corte abre num enquadramento amplo e ilegível antes do zoom.
- motion 6: o zoom log funciona (batidas 8–11, 32–37), mas três cortes começam pequenos demais e o zoom parece correr atrás.
- variety 7: batidas 12–27 são o mesmo painel do Git por 7,5 s; o único evento novo é o sublinhado no 22.
- brand 8: só capturas reais, fundo `#17141f`, um destaque (`#d78787`), Inter Display e JetBrainsMono.
- sync 8: 35/37 hits a até 20 ms (mediana 2,5 ms); `sub@64` e `tick@74` saem a −23 e −25 ms. Mix −14,0 LUFS, −1,2 dBTP.

Worst three (most damaging first):
1. [batidas 0–3, 16x9] O gancho é uma tela inteira ilegível → o polegar não para em textura → recortar o chat do agente em [0, 6, 88, 22] e empurrar até [2, 8, 70, 16] durante as 4 batidas, para o texto do agente trabalhando ficar legível e em movimento.
2. [batidas 8, 52, 72] O corte abre no enquadramento amplo (`de`) e o zoom leva 1,5 batida para ficar legível → o primeiro quadro de cada seção é ruído → `de` mais fechado: tomada 3 [0, 0, 71, 20], tomada 11 [0, 0, 71, 22], tomada 15 [20, 0, 140, 32].
3. [batidas 18–27] A previsão de merge fica parada 10 batidas → monotonia no Git → a tomada 5 abre em `git.png` com o mesmo recorte e no tempo 20 corta para `git-merge.png`, a mesma área com o menu do `v` aberto (antes e depois reais); o sublinhado segue no 22.

Checks failed: nenhum dos banidos; maior intervalo sem evento novo: batidas 22–28 (2,8 s). Cartão final parado ≥ 1,5 s: passa.
Verdict: ANOTHER ROUND

## Round 2
| hook | read | motion | variety | brand | sync | min |
|  8   |  7   |   7    |    8    |   8   |  8   |  7  |

Notas, com a evidência:
- hook 8: batidas 0–3 mostram o agente trabalhando, legível no phone_p1, com o título por cima e um empurrão lento.
- read 7: no cartão final (batidas 90–95), os comandos a 44 px ficam no limite no phone_p3; a tomada 16 (batida 76) abre na tela inteira, ilegível.
- motion 7: os cortes das batidas 8, 52 e 72 já abrem legíveis; a tomada 2 (batidas 4–7) abre para a tela inteira e o painel recém-chegado fica pequeno.
- variety 8: o Git agora tem o corte para o menu aberto no tempo 20; maior trecho sem evento novo: 2 batidas.
- brand 8: sem mudança.
- sync 8: 36/38 hits a até 20 ms (mediana 2,6 ms). Mix −14,0 LUFS, −1,2 dBTP.

Worst three (most damaging first):
1. [batidas 90–95] Comandos de instalação pequenos no celular → é a ação que o vídeo pede → `cartao()`: comandos a 54 px (altura de x ~30) e frase a 120 px, linhas a 88 px.
2. [batida 76] A tomada 16 abre na tela inteira a 0,54× → `de` = [0, 0, 100, 26].
3. [batidas 4–7] O painel entra pequeno → `ate` da tomada 2 = [20, 0, 140, 34] (célula de 26 px), com o painel inteiro e parte do chat.

Checks failed: nenhum.
Verdict: ANOTHER ROUND

## Round 3
| hook | read | motion | variety | brand | sync | min |
|  8   |  8   |   8    |    8    |   9   |  8   |  8  |

Notas, com a evidência:
- hook 8: o quadro 0 já mostra o agente trabalhando, legível, com o empurrão; no tempo 4 o painel entra pela direita com mola e o nome em coral (tira gancho-git).
- read 8: no phone_p1–3, todas as legendas e os dois comandos do cartão se leem. Medidas: altura de x da legenda 54 px × 0,55 ≈ 30 px (mínimo 22); a menor célula em quadro final é a da tomada 2, com 0,65 × 40 = 26 px (mínimo 26); o recorte nunca corta uma linha ao meio (corte na divisa de linha).
- motion 8: zoom log com o centro linear em 1/s; molas `snappy` nas entradas; o desfoque de movimento mistura um único subquadro nos cortes 28 e 76 (tiras git-specs, wb-agente), sem quadro vazio.
- variety 8: 18 tomadas em 45 s, maior trecho sem evento novo: 2 batidas (0,94 s); escala muda de tela inteira a 4 linhas.
- brand 9: só capturas reais; fundo `#17141f`; destaque único `#d78787` (título, sublinhados, `claude` nos comandos); Inter Display + JetBrainsMono.
- sync 8: 36/38 hits a até 20 ms (mediana 2,6 ms); os dois de fora (batidas 64 e 74) saem a −23 e −25 ms e caem num ataque do bumbo da trilha. Mix −14,1 LUFS, −1,2 dBTP.

Worst three (restam, sem bloquear):
1. [batidas 64, 74] dois hits a 23–25 ms do ataque mais próximo: imperceptível, a 3–5 ms do limite.
2. [batidas 28, 76] um subquadro de mistura no corte por causa do desfoque de movimento: invisível a 60 fps.
3. [batidas 4–7] o chat do agente está em inglês (o Claude Code respondeu em inglês); as legendas, o painel e o cartão estão em português.

Checks failed: nenhum. Cartão parado de 42,5 a 45 s (2,5 s).
Verdict: READY
