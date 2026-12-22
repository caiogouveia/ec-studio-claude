## Why

O repositório não tem CI: os testes só rodam quando alguém publica pelo `scripts/release.sh`, numa máquina só. Um pull request quebrado não é percebido, e as 32 falhas dos scripts no macOS nunca apareceram.

## What Changes

- Um workflow do GitHub Actions roda em cada push no `main`, em cada pull request e sob demanda, no Linux e no macOS.
- As conferências do release (validação, testes do mod, documentação e scripts) saem do `scripts/release.sh` para um `scripts/check.sh`, usado pelo release e pelo CI.
- O CI instala uma versão fixa do Claude Code, anotada no repositório.
- A checagem de dados pessoais das fixtures deixa de acusar o usuário `runner` do GitHub, que coincide com uma palavra das fixtures de CI.
- O README ganha uma seção sobre o CI.

## Capabilities

### New Capabilities

- `continuous-integration`: quando o CI roda, em que sistemas, o que confere e com quais permissões.

### Modified Capabilities

Nenhuma. O que o `scripts/release.sh` confere e a ordem dos passos não mudam.

## Impact

- Novos: `.github/workflows/ci.yml`, `.github/claude-code-version` e `scripts/check.sh`.
- `scripts/release.sh` (chama o `check.sh`), `scripts/test-scripts.sh` (checagem de dados pessoais) e `README.md`.
- Dependências do CI: `actions/checkout`, `actions/setup-node` e o instalador oficial do Claude Code.
