## MODIFIED Requirements

### Requirement: Sub-abas da aba Git
A aba Git SHALL ter três sub-abas, Status, CI e Segurança, nessa ordem, alcançáveis por `[` / `]` e pelo clique no rótulo. Status é o conteúdo da aba Git de antes desta mudança, com as mesmas teclas; CI segue a capability `ci-runs` e Segurança a capability `security-alerts`, cada uma com teclas próprias. A aba Git abre na última sub-aba usada na sessão, e em Status na primeira vez.

#### Scenario: Trocar para CI
- **WHEN** a pessoa está na sub-aba Status da aba Git e tecla `]`
- **THEN** a sub-aba CI aparece, e `[` volta para Status

#### Scenario: Primeira abertura
- **WHEN** a pessoa abre a aba Git pela primeira vez na sessão
- **THEN** a sub-aba Status aparece, como antes da mudança

#### Scenario: Dar a volta
- **WHEN** a pessoa está na sub-aba Segurança e tecla `]`
- **THEN** a sub-aba Status aparece, e `[` em Status leva a Segurança
