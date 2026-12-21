# Spec Delta

## Purpose

Refine the Authority Manager Markdown intake so an operator can add a validated article without navigating a technical dry-run stepper.

## MODIFIED Requirements

### Requirement: Upload intake is drag-and-drop and commit-first
The `Crear nuevo` UI SHALL accept exactly one `.md` file through drag-and-drop or file selection, run server-side validation, and commit the validated article directly through the existing multipart upload endpoint. The UI SHALL NOT expose a dry-run toggle, processing-mode selector, or technical pipeline explanation as part of the normal intake.

#### Scenario: Valid Markdown is dropped
- **WHEN** the operator drops one valid `.md` file
- **THEN** the UI validates it, commits it through the existing authenticated upload path, closes the intake, and refreshes Artículos with the new row

#### Scenario: Invalid Markdown is dropped
- **WHEN** the file fails frontmatter, duplicate, extension, or content validation
- **THEN** the UI shows a concise actionable error, does not add a row, and does not mutate ready/calendar state

#### Scenario: Upload is accepted
- **WHEN** validation and commit succeed
- **THEN** the article is added to the Artículos list only; calendar scheduling remains a separate explicit action

### Requirement: Upload keeps server-side safety contracts
The existing worker rules for one Markdown file, authentication, duplicate/idempotency, path traversal, malformed frontmatter, and safe error messages SHALL remain unchanged.

#### Scenario: Unsafe upload remains rejected
- **WHEN** the operator drops a non-Markdown file, unsafe filename, duplicate slug, or malformed article
- **THEN** the worker rejects it without writing to ready or changing the calendar, and the UI shows a concise safe error
