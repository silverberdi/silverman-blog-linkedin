# Spec Delta

## MODIFIED Requirements

### Requirement: Honest channel status display

When a channel status is `completed`, the console MUST use the green completed styling and a visible check icon. Pending and in-progress channel states MUST retain their channel icon; in-progress LinkedIn MUST retain its sent/total badge.

#### Scenario: Completed channel has check

- **WHEN** Blog or LinkedIn is fully published
- **THEN** the green channel control displays a check icon

#### Scenario: In-progress LinkedIn retains progress identity

- **WHEN** only a subset of LinkedIn variants is published
- **THEN** the control displays the LinkedIn icon with the sent/total badge and does not display the completed check
