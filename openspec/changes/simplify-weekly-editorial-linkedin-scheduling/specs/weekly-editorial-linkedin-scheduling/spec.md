# Spec Delta

## Purpose

Define a simple weekly editorial rhythm and a predictable three-post LinkedIn sequence for every approved article, with one operator-selected anchor and stable, human-looking publication times.

## ADDED Requirements

### Requirement: Weekly editorial cadence

The system SHALL plan Flow A articles for Monday and Wednesday and SHALL reserve Friday for at least one approved Flow B article when Flow B has eligible content.

#### Scenario: Weekly plan has the three editorial slots
- **WHEN** the operator views a future editorial week
- **THEN** the plan exposes Monday and Wednesday Flow A slots and a Friday Flow B slot without overlapping blog publication slots

#### Scenario: No approved Flow B content exists
- **WHEN** Friday has no approved Flow B article
- **THEN** the system leaves Friday unfilled or reports the missing approval and MUST NOT publish an unapproved Flow B draft

### Requirement: Three LinkedIn publications per article

Every approved article entering LinkedIn distribution SHALL produce exactly three scheduled LinkedIn publications on the anchor local calendar day and the next two local calendar days.

#### Scenario: Anchor creates consecutive publication dates
- **WHEN** the operator saves a valid LinkedIn anchor date for an approved article
- **THEN** the response contains three distinct publications dated anchor day, anchor plus one day, and anchor plus two days

#### Scenario: LinkedIn cannot precede the blog
- **WHEN** the selected anchor is earlier than the article's blog publication time
- **THEN** scheduling fails with a validation error and no LinkedIn schedule is written

### Requirement: Stable human-looking publication times

The system SHALL assign deterministic times per campaign and sequence position, SHALL keep them inside the configured publishing window, and SHALL never choose minute `00`, `30`, or `45`.

#### Scenario: Repeated scheduling is idempotent
- **WHEN** the same campaign, anchor, and policy version are scheduled more than once
- **THEN** the three UTC timestamps are identical and no duplicate publications are created

#### Scenario: Forbidden minute is avoided
- **WHEN** a publication time is generated
- **THEN** its minute is not `00`, `30`, or `45`

### Requirement: LinkedIn post source contract

Each of the three scheduled LinkedIn publications SHALL reference the source blog URL and the generated image asset for the article.

#### Scenario: Package contains blog link and image
- **WHEN** the three-publication package is returned
- **THEN** every publication metadata record contains the canonical blog URL and generated image reference

### Requirement: Flow B content and common distribution path

Approved Flow B articles SHALL use the same three-publication sequence as Flow A. Flow B generated content SHALL be in clear professional English, cover approved engineering/AI/architecture/agile/industry topics, and cite a source when it relies on a study or publication.

#### Scenario: Approved Flow B enters common scheduling
- **WHEN** an operator approves a Flow B blog draft and it enters the normal publication path
- **THEN** it receives the same three-day LinkedIn schedule as Flow A and no separate Flow B scheduler is used

#### Scenario: Source is cited
- **WHEN** Flow B content relies on an external study or publication
- **THEN** the generated content names or links the source in the relevant post or article metadata

### Requirement: Schedule API exposes the derived sequence

The scheduling API SHALL accept one LinkedIn anchor and SHALL return the complete derived sequence before commit and after commit. n8n SHALL invoke it through authenticated HTTP Request nodes only.

#### Scenario: Calendar preview shows all three dates
- **WHEN** the console requests a dry-run for an anchor
- **THEN** the API returns the three calculated local and UTC timestamps without mutating campaign or calendar state

#### Scenario: n8n remains HTTP-only
- **WHEN** Flow A or approved Flow B invokes scheduling
- **THEN** orchestration calls the worker over HTTP and does not use Execute Command, SSH, filesystem, or direct LinkedIn API nodes

