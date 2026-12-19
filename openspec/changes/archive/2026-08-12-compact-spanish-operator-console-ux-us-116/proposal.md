# Change: Compact Spanish Operator Console UX (US-116)

## Why

Authority Manager is now operationally capable, but the operator experience still exposes too much text, mixed English/Spanish chrome, oversized controls, and diagnostic explanation in primary views. This creates cognitive load during routine operation and makes the product feel less modern than the React/Vite stack allows.

US-116 tightens the existing BL-038 console into a denser Spanish-first operational app. It is a frontend UX refinement over the implemented US-114/US-115 surfaces, not a new publication pipeline.

## What Changes

- Normalize primary operator-facing chrome and action labels to Spanish.
- Reduce always-visible explanatory text in Inicio and operational messages; keep details available through progressive disclosure.
- Make the shell and primary controls more compact so desktop width is used for work, not oversized buttons and repeated copy.
- Reframe Inicio as a dense operator cockpit: one top action, compact action list, compact metrics, and shortcuts.
- Keep technical diagnostics, backend labels, immutable identifiers, and raw error details secondary or advanced.
- Add focused frontend regression coverage for Spanish chrome, compact operational messages, and dense Inicio behavior.

## Out of Scope

- No new backend endpoints.
- No Flow A, Flow B, schedule, cadence, sequence, recovery, or LinkedIn publication rule changes.
- No X/Twitter publishing.
- No analytics/effectiveness dashboard or metric auto-fetch worker.
- No scraping and no dependency on unavailable LinkedIn read permissions.
- No replacement of the approved React + TypeScript + Vite separated console stack.

## Evidence

- Focused Vitest for US-116 UX contract.
- `npm run build`
- `openspec validate compact-spanish-operator-console-ux-us-116 --strict`
- `openspec validate --specs --strict`
