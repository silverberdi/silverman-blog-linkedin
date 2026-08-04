## 1. Selected-day agenda model and Month wiring

- [x] 1.1 Confirm Calendario still hosts Week + Month via ViewSwitcher and shared store `selectedDayKey` / `localDayKey` day bucketing; do not invent a second calendar SoT or new schedule-visibility cache
- [x] 1.2 Add SelectedDayAgenda view-model helpers: filtered items for `selectedDayKey` in chronological/operator-useful order; empty vs filter-hidden day detection; reuse existing schedule snapshot fields only
- [x] 1.3 Wire Month day cell / day chrome click (and keyboard Enter/Space where already supported) to set `selectedDayKey` and open/focus SelectedDayAgenda — not EventModal for multiple items
- [x] 1.4 Wire Month “+N more” overflow to open/focus SelectedDayAgenda for that day
- [x] 1.5 Keep event chip primary action → EventModal for the single item (Week and Month); do not overload chips with secondary actions
- [x] 1.6 Only if existing schedule-visibility snapshot cannot supply required agenda fields without inventing truth: pause and document before any additive worker aggregation endpoint — default is no new worker routes; if added, include backend contract tests — **N/A: existing schedule-visibility snapshot sufficient; no new worker routes**

## 2. SelectedDayAgenda UI (desktop + mobile)

- [x] 2.1 Implement SelectedDayAgenda component: desktop side panel beside Month; mobile bottom sheet/drawer; dark theme; readable hierarchy; touch-friendly row targets on mobile
- [x] 2.2 Agenda rows show channel + Spanish/operator state labels (Blog vs LinkedIn; Programada / En espera de envío / Publicada en LinkedIn / Publicada en blog / Fallida / Bloqueada / Cancelada / Aplazada as evidenced); no invented draft/backlog placeholders
- [x] 2.3 Agenda rows show operator-local time (US-040I helpers) clearly enough to avoid UTC-as-primary confusion; timezone cue where useful
- [x] 2.4 Agenda row primary action opens EventModal (or existing Publication/Article detail navigation); secondary actions stay in EventModal/detail (reschedule, cancel, reopen, publish now, open blocker, recovery/health when relevant)
- [x] 2.5 Honest agenda empty states: truly empty day vs filters hid items (clear/reset filters path); keep month cells readable (detail in agenda, not tiny cell walls)
- [x] 2.6 Do not implement drag-and-drop; ensure efficient reschedule remains available via ScheduleEditor from EventModal/agenda

## 3. Preserve Week, density, filters, mutations, and BL-038 surfaces

- [x] 3.1 Verify Week chips, density cues (unfiltered membership), cadence `!`, sequence `S`, and EventModal access have no intentional regression
- [x] 3.2 Keep Filters / StatusSummary hidden-critical cue visible when filters hide criticals while Calendario/agenda is active
- [x] 3.3 Ensure reschedule/cancel/reopen/publish-now/replan from calendar entry points still use existing worker APIs with dry-run default, confirm-for-real, `canMutate`, and density/cadence/shift-forward guardrails (no new frontend engine)
- [x] 3.4 Preserve US-106 nav (seven destinations), US-107 Inicio/Action Inbox, US-108 Artículos, US-109 Recovery Center, US-110 LinkedIn Health; do not start US-112 Drafts/Backlog deep workflows
- [x] 3.5 Update/reconcile any component comments or copy that still claim “day click MUST NOT open agenda” so they match the controlled SelectedDayAgenda rule

## 4. Tests and regression

- [x] 4.1 Add Vitest `us111.*` covering: Month/Week coexistence under Calendario; Month day select → SelectedDayAgenda; “+N more” → agenda; chip → EventModal; channel/state labels; local time on agenda; hidden-critical cue with filters; empty vs filter-hidden agenda; reschedule dry-run vs commit honesty path still reachable; no DnD required
- [x] 4.2 Update US-040H / viewport (and related) tests that assert absolute “no day-agenda dump” so they allow controlled SelectedDayAgenda while still forbidding uncontrolled multi-item dumps and multi-item EventModal opens
- [x] 4.3 Smoke-regression: existing Week density/cadence/sequence, EventModal, ScheduleEditor, Filters, US-106 nav language suites still pass for Calendario-related assertions
- [x] 4.4 If additive aggregation endpoint was added (1.6), add backend/API contract tests; otherwise N/A — **N/A**
- [x] 4.5 Run targeted console Vitest for touched suites; fix warnings attributable to this change; `git diff --check` clean on touched paths

## 5. Docs and business validation

- [x] 5.1 Update `docs/CURRENT-STATE.md` to note US-111 calendar operational planning surface implemented (Vitest); explicitly state Story accepted still requires desktop/mobile visual walkthrough; no RUNTIME-STATE change unless live flags change (none expected)
- [x] 5.2 Update `docs/product/progress-checklist.md` / `docs/product/user-stories.md` only for demonstrated gates (work started / outcome demonstrated when shown); do not mark Story accepted or BL-038 closed from code alone
- [x] 5.3 Business validation note: US-111 independently verifiable; US-112 not implemented; Week/Month coexistence + selected-day agenda delivered; no new browser scheduler/publish logic; enablement not mutated; operator desktop/mobile walkthrough remains the Story accepted gate beyond Vitest
