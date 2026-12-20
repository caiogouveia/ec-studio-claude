## MODIFIED Requirements

### Requirement: Linha das abas
Abaixo da régua, a linha das abas SHALL mostrar `1 Arq  2 Dif  3 Git  4 Spc  5 Prj  6 Tst`. Com largura de 60 colunas ou mais, mostra os rótulos longos (`Arquivos`, `Diffs`, `Git`, `Specs`, `Projeto`, `Testes`). A aba ativa usa `inverseText` sobre `claude`. Na aba Specs, uma segunda linha mostra as sub-abas `Changes  Detalhe  Docs  Deps  Issues`, e na aba Testes, `Execução  Cobertura  Lentos  Specs`, com a ativa destacada.

#### Scenario: Doca estreita
- **WHEN** o painel está na doca com 46 colunas
- **THEN** a linha das abas mostra `1 Arq  2 Dif  3 Git  4 Spc  5 Prj  6 Tst`

#### Scenario: Sub-abas da aba Testes
- **WHEN** a aba Testes está à mostra na sub-aba Cobertura
- **THEN** a segunda linha mostra `Execução  Cobertura  Lentos  Specs`, com `Cobertura` destacada
