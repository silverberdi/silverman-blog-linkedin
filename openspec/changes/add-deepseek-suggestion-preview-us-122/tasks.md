## 1. Contract and backend

- [ ] Define the authenticated preview request/response schema and explicit non-mutating semantics.
- [ ] Implement the bounded DeepSeek preview route using existing configuration and prompt safeguards.
- [ ] Add fail-closed provider/error mapping and Spanish-safe public error codes.

## 2. Console workflow

- [ ] Add an operator-triggered suggestion control to eligible Action Inbox alarms.
- [ ] Render suggestion/evidence/provider state with explicit Confirmar / Cancelar controls.
- [ ] Route confirmation only through an existing safe mutation and refresh affected work areas.

## 3. Verification

- [ ] Add tests proving scheduled data cannot become performance claims.
- [ ] Add tests proving preview never mutates and confirmation does.
- [ ] Add local operator walkthrough evidence and strict OpenSpec validation.
