## 1. Drafts IA work area shell and list

- [x] 1.1 Mount `DraftsIaWorkArea` from `AppShell` when `activeWorkArea === "drafts-ia"`; remove `WorkAreaScaffold` as the primary Drafts IA content
- [x] 1.2 Stop auto-opening `FlowBPendingDraftsModal` on nav select as the primary path; keep modal only if needed for continuity, otherwise retire primary dependency
- [x] 1.3 Implement Drafts IA dense list powered by existing `GET /flow-b/pending-approval-drafts`: title/topic, origin/gap context when available, image presence, approval status, next action
- [x] 1.4 Add purposeful empty state with next safe step (not generic “no data”; may point to Gap settings in Sistema without requiring Tools overflow)
- [x] 1.5 Only if existing pending-approval payloads cannot supply required list fields without inventing truth: pause and document before any additive worker aggregation endpoint — default is no new worker routes; if added, include backend contract tests — **N/A: existing payloads sufficient; no new worker routes**

## 2. Drafts IA detail, actions, and human-gate honesty

- [x] 2.1 Implement draft detail (desktop split / mobile detail swap patterned after Artículos): preview body + image via existing detail/image endpoints
- [x] 2.2 Wire approve / reject / promote through existing worker POSTs with `canMutate`, session fail-closed, and clear outcome/error copy; preserve approve decision-only vs promote-to-ready semantics
- [x] 2.3 Surface explicit copy that blog approve/promote is the mandatory Flow B human gate; MUST NOT imply a second mandatory LinkedIn review gate after promotion; MUST NOT present promote as Publicada en LinkedIn or enablement mutation
- [x] 2.4 When gap/calendar context exists on the draft, offer navigation-only link into Calendario planning context (set work area + day/week cursor); do not auto-mutate discovery, draft generation, scheduling, or LinkedIn publication
- [x] 2.5 Mobile: reading a draft and taking primary action works without horizontal scroll or cramped primary buttons

## 3. Backlog work area list/detail and workflows

- [x] 3.1 Mount `BacklogWorkArea` from `AppShell` when `activeWorkArea === "backlog"`; remove `WorkAreaScaffold` as the primary Backlog content
- [x] 3.2 Stop auto-opening `ContentBacklogModal` on nav select as the primary path; keep modal only if needed for continuity, otherwise retire primary dependency
- [x] 3.3 Implement dense Backlog list/detail from existing editorial backlog APIs: priority, rank, dependencies, status, target date, audience/objective/format, planning notes where available
- [x] 3.4 Preserve create/update, dependency validation (cycle/dangling fail closed), and reorder/rank via existing worker endpoints
- [x] 3.5 Add useful client-side filters by status/priority/date over the existing list response (no new filter SoT unless 1.5-style necessity arises — prefer none)
- [x] 3.6 Purposeful empty state with next safe step (e.g. create first item); MUST NOT present emptiness as Flow B blocked
- [x] 3.7 Optional navigation-only link from backlog `target_date` into Calendario when useful; no auto-mutation
- [x] 3.8 Mobile: read item + primary action without horizontal scroll or cramped buttons

## 4. Preserve BL-038 surfaces, Inbox deep-links, and Gap settings independence

- [x] 4.1 Preserve US-106 nav (seven destinations) and operator language; Gap settings may remain Sistema/Tools — Drafts IA and Backlog must not require Tools overflow discovery
- [x] 4.2 Wire Action Inbox (and any store focus flags) so Drafts IA / Backlog destinations open the first-class work areas and select draft/item when an id is provided and evidenced
- [x] 4.3 Smoke-preserve US-107 Inicio, US-108 Artículos, US-110 LinkedIn Health, US-109 Recovery Center, US-111 SelectedDayAgenda — no intentional regression
- [x] 4.4 Confirm no new mandatory dependency from Flow B discovery/draft/gap-trigger modules to backlog; no enablement mutation; no n8n Execute Command; no public worker exposure

## 5. Tests and regression

- [x] 5.1 Add Vitest `us112.*` covering: Drafts IA + Backlog reachable from primary nav; list fields; approve/reject/promote; backlog create/update/reorder (+ dependency failure clarity); filters where present; empty states with next step; human-gate copy (no second LinkedIn gate); mobile-friendly primary action patterns
- [x] 5.2 Update US-106 / US-080 / US-049 / US-050 / headerTools (and related) tests that assume modal-only primary path so they target work-area surfaces while preserving behavioral coverage
- [x] 5.3 If additive aggregation endpoint was added (1.5), add backend/API contract tests; otherwise N/A — **N/A**
- [x] 5.4 Run targeted console Vitest for touched suites; fix warnings attributable to this change; `git diff --check` clean on touched paths

## 6. Docs and business validation

- [x] 6.1 Update `docs/CURRENT-STATE.md` to note US-112 Drafts IA + Backlog first-class work areas implemented (Vitest); explicitly state Story accepted still requires desktop/mobile visual walkthrough for both areas; no RUNTIME-STATE change unless live flags change (none expected)
- [x] 6.2 Update `docs/product/progress-checklist.md` / `docs/product/user-stories.md` only for demonstrated gates (work started / outcome demonstrated when shown); do not mark Story accepted or BL-038 closed from code alone
- [x] 6.3 Business validation note: US-112 independently verifiable; Drafts IA + Backlog first-class list/detail delivered; Flow B approve/promote human gate honesty preserved; no new browser discovery/draft/schedule/publish engines; enablement not mutated; operator desktop/mobile walkthrough remains the Story accepted gate beyond Vitest
