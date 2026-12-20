# Spec Delta

## ADDED Requirements

### Requirement: Vídeo de lançamento no README
O README do mod SHALL mostrar, logo depois do título, o pôster do vídeo de lançamento. O pôster MUST ser uma imagem commitada no repositório e MUST levar ao vídeo anexado à release do GitHub em `eusener/ec-studio-claude`. A release MUST existir antes de o README com o link ser enviado ao GitHub, para o link nunca apontar para uma release inexistente.

#### Scenario: Abrir o README no GitHub
- **WHEN** alguém com acesso ao repositório abre o README do mod no GitHub
- **THEN** vê o pôster logo abaixo do título, e o clique abre a release com o `final.mp4`
