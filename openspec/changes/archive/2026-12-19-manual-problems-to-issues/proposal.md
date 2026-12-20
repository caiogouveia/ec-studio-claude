## Why

O manual técnico lista os problemas do código por urgência (170 neste projeto), mas eles só existem no HTML do manual. Para virar trabalho no GitHub, cada um precisa ser copiado à mão, e nada mostra quais já viraram issue. Ver INTENT.md.

## What Changes

- A sub-aba Issues (aba Specs) ganha o botão `problemas do manual (<n>)` e a tecla `m`, que só aparecem quando o manual do projeto foi lido, é do mesmo repositório e tem problemas, e o repositório das issues está acessível.
- O botão abre a lista dos problemas do manual dentro da sub-aba Issues: todos, críticos e altos primeiro, com urgência, módulo, texto e evidência, filtráveis com `f`. `m` ou `h` voltam à lista de issues.
- Num problema, `a` abre o campo da nova issue já preenchido (título e corpo com urgência, módulo, evidência e o caminho da página do módulo no repositório). Enter guarda e arma, e o `a` seguinte publica, como a nova issue de hoje.
- A issue publicada leva o rótulo `manual-tecnico` (criado no repositório se faltar) e uma marca oculta no corpo que identifica o problema. A pessoa não edita a marca.
- O painel lê as issues com o rótulo `manual-tecnico`, abertas e fechadas, e mostra o número e o estado da issue ao lado de cada problema que já tem uma. Criar outra issue para ele pede uma confirmação a mais.
- Sem conseguir ler as issues do rótulo (lendo, falha ou mais de 500), o painel não deixa criar, e confere de novo logo antes de criar, para não duplicar.
- `o` no problema abre a página do módulo no navegador, como o `o` da sub-aba Manual.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `github-issues`: a sub-aba Issues passa a listar os problemas do manual e a criar issues a partir deles, com rótulo, marca e conferência de duplicadas; a tecla `m` entra nas teclas da sub-aba.

## Impact

- **Código:** `mods/ec-studio/hooks/issues/` (sub-aba e chamadas ao `gh`), `hooks/issues/draft.tsx` (o rascunho com uma origem nova), `hooks/project/manual.ts` (leitura do manual a partir da sub-aba Issues), `hooks/tabs.ts` (mapa de teclas) e `types/index.d.ts` (estado da vista).
- **Comandos externos:** o `gh` ganha três chamadas: listar as issues do rótulo, criar o rótulo e criar a issue com o rótulo. Nenhuma roda sem a pessoa pedir, exceto a leitura.
- **Documentação:** `mods/ec-studio/README.md` (sub-aba Issues e tabela de teclas), conferido pelo `check-docs`.
- **Testes:** `mods/ec-studio/tests/` (vista dos problemas, rascunho, marca, duplicadas, falhas do `gh`).
- O `manual.py` e o manual não mudam.
