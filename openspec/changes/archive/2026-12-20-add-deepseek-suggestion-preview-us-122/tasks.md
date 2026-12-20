## 1. Contract and backend

- [x] Define the authenticated preview request/response schema and explicit non-mutating semantics.
- [x] Implement the bounded DeepSeek preview route using existing configuration and prompt safeguards.
- [x] Add fail-closed provider/error mapping and Spanish-safe public error codes.

## 2. Console workflow

- [x] Add an operator-triggered suggestion control to eligible Action Inbox alarms.
- [x] Render suggestion/evidence/provider state with explicit Confirmar / Cancelar controls.
- [x] Route confirmation only through an existing safe mutation and refresh affected work areas.

## 3. Verification

- [x] Add tests proving scheduled data cannot become performance claims.
- [x] Add tests proving preview never mutates and confirmation does.
- [x] Add local operator walkthrough evidence and strict OpenSpec validation.
