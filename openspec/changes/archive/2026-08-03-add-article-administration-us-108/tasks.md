## 1. Article aggregation model

- [x] 1.1 Add frontend article administration model/types (`ArticleRecord`, pipeline stages, LinkedIn publication refs, attention/origin/status fields) keyed by existing `campaignId` as ID técnico — no new article SoT
- [x] 1.2 Implement aggregator that groups schedule-visibility (+ pending/issue signals) by `campaignId` into Artículos with title/slug-derived title, origin when known, blog status, LinkedIn package/schedule status, publication count, next scheduled, attention — reuse US-083/US-106 label maps; never invent LinkedIn live from schedule/package alone
- [x] 1.3 Attention vocabulary: Procesamiento detenido / Requiere recuperación (add shared constant if missing) / Requiere atención; never “expired campaign” / “campaña expirada”
- [x] 1.4 Pipeline timeline builder from evidenced fields only (approved/ready, queued, blog handoff/Publicada en blog, package generated, distribution scheduled as Programada/En espera, source processed, failures/recovery) — no primary `flow_a_complete` / `distribution_scheduled` copy
- [x] 1.5 Client-side search/filter helpers: title, status, origin, attention-required, date window where timestamps exist
- [x] 1.6 Only if schedule multi-month reads are insufficient: wire authenticated typed-client for existing `GET /flow-a/operational-status` as additive enrichment; do not invent a new `/articles` endpoint unless apply is blocked and design is updated — **N/A: schedule + pending issue aggregation was sufficient; no operational-status client added**

## 2. Artículos list and detail UI

- [x] 2.1 Replace Artículos `WorkAreaScaffold` with list + detail work area (desktop master-detail or equivalent; mobile list→detail with back); preserve US-106 nav and dark theme
- [x] 2.2 List rows/cards show minimum US-108 fields; title/status dominate; ID técnico secondary; blog live visually/verbally distinct from LinkedIn live; no Campaign primary labels
- [x] 2.3 Detail: pipeline timeline + grouped LinkedIn publications with operator states and next actions; useful empty Artículos state when no records
- [x] 2.4 Gated diagnostics disclosure (collapsed by default): ID técnico, Estado del flujo, source paths, technical evidence, raw reason codes
- [x] 2.5 Safe actions only: open publication (EventModal), open calendar slot, open Recovery Center → Sistema framing (no US-109 mutate/inspect), refresh via existing `refreshAll`, view diagnostics — opening/listing MUST NOT call publish/package/schedule/recovery/LinkedIn mutate endpoints

## 3. Action Inbox deep-link and filters chrome

- [x] 3.1 Extend US-107 `articulos` destination activation to set selected article by `campaignId` / ID técnico; select detail when evidenced; honest not-found when missing after load
- [x] 3.2 Wire Artículos search/filter UI to aggregator helpers; honest empty filtered state
- [x] 3.3 Ensure Inicio Action Inbox article links land on real Artículos detail (update any scaffold-only routing assumptions)

## 4. Tests and regression

- [x] 4.1 Add Vitest `us108.*` covering: article grouping; status vocabulary (blog vs LinkedIn; no Campaign; no expired campaign); diagnostics gating; linked publication association; no-mutation on open/list (spy); dense list; empty state; mobile/narrow smoke; inbox deep-link select + missing ID framing
- [x] 4.2 Update US-106/US-107 tests that assert Artículos scaffold-only copy without weakening nav/language/inbox assertions
- [x] 4.3 Run targeted console Vitest for touched suites; fix warnings attributable to this change; `git diff --check` clean on touched paths

## 5. Docs and business validation

- [x] 5.1 Update `docs/CURRENT-STATE.md` to note US-108 Article Administration implemented (Vitest); explicitly state Story accepted still requires operator dense/empty Artículos walkthrough on desktop/mobile; no RUNTIME-STATE change unless live flags change (none expected)
- [x] 5.2 Update `docs/product/progress-checklist.md` / `docs/product/user-stories.md` only for demonstrated gates (work started / outcome demonstrated when shown); do not mark Story accepted or BL-038 closed from code alone
- [x] 5.3 Business validation note: US-108 independently verifiable; US-109–US-112 not implemented; operator dense/empty Artículos walkthrough remains the Story accepted gate beyond Vitest
