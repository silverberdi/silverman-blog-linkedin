# Spec Delta

## MODIFIED Requirements

### Requirement: LinkedIn derivative package and distribution rules

The artifact MUST define a **derivative package** as exactly three LinkedIn posts linked to a single source blog post via campaign metadata. One package is a consecutive three-day sequence, not simultaneous publication and not a four-variant audience rotation. The artifact MUST define the three positions, the source blog URL and generated image requirement, distinct hooks/objectives/CTAs, and the requirement for publish-confirmed `source_public_url` before link CTAs in Flow A.

#### Scenario: Package minimum variants

- **WHEN** an operator reads `#linkedin-derivative-package`
- **THEN** the section specifies exactly three default posts tied to one source blog and does not require four variants or three-day spacing between consecutive posts

#### Scenario: Non-simultaneous publication encoded

- **WHEN** an operator reads `#linkedin-distribution-strategy`
- **THEN** the section requires publication on the anchor day and the following two days with one distinct scheduled time per day

