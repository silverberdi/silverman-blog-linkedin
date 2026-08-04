## Context

See proposal.md — Why. After US-106–US-111, Authority Manager has seven primary work areas, Action Inbox, Artículos, Recovery Center, LinkedIn Health, Calendario with SelectedDayAgenda, and US-106 nav labels for **Drafts IA** / **Backlog**.

Current Drafts IA / Backlog gap for US-112:

| Surface | Today | US-112 need |
|---------|-------|-------------|
| Nav destinations | First-class (`drafts-ia`, `backlog`) | Keep |
| Primary content | `WorkAreaScaffold` + auto-open modal | Dense list/detail work areas |
| Flow B drafts UI | `FlowBPendingDraftsModal` (US-080/US-081) | Lift into `DraftsIaWorkArea` list/detail |
| Backlog UI | `ContentBacklogModal` (US-049/US-050) | Lift into `BacklogWorkArea` list/detail |
| Human gate honesty | Present in modal copy partially | Explicit: blog approve/promote is mandatory Flow B gate; no second mandatory LinkedIn review |
| Empty states | Modal-centric | Purposeful next-safe-step empties in work areas |
| Mobile | Modal dialogs | Read + primary action without horizontal scroll / cramped buttons |
| Gap settings | Tools / Sistema-adjacent | May stay; must not gate Drafts/Backlog discovery |
| Calendar links | Limited | Link when gap/schedule data exists; no auto-mutation |

Existing reusable inputs (no new SoT):

| Source | Role |
|--------|------|
| `GET /flow-b/pending-approval-drafts` (+ detail/image) | Draft list/detail/preview |
| `POST …/approve`, `…/reject`, `…/promote` | Safe draft mutations |
| `GET/POST /editorial/content-backlog`, `PUT …/{id}`, `PUT …/reorder` | Backlog CRUD + rank |
| `ArticulosWorkArea` list/detail + mobile detail swap | UX pattern to mirror |
| Action Inbox destinations `drafts-ia` / `backlog` | Deep-link into work areas |
| Gap settings (US-076) | Optional Sistema/settings path |
| Calendario / SelectedDayAgenda | Optional planning context navigation |

Authority: US-112 ACs (`docs/product/user-stories.md`); BL-038 apply order US-111 → **US-112**; CURRENT-STATE — US-106–US-111 implemented (Vitest), US-112 not started.

HTTP boundary: console → worker only (ADR-0001). No n8n Execute Command. Prefer existing endpoints; additive aggregation only if strictly necessary.

## Goals / Non-Goals

**Goals:**

- First-class Drafts IA and Backlog list/detail work areas replacing scaffold+modal as the primary path.
- Preserve approve/reject/promote and backlog create/update/reorder/dependency validation via existing worker HTTP.
- Explicit Flow B human-gate honesty; purposeful empties; mobile-readable primary actions.
- Optional calendar/gap links without auto-mutation; preserve US-106–US-111 surfaces.
- Vitest evidence; Story accepted still needs desktop/mobile walkthrough.

**Non-Goals:**

- Enablement mutation; new browser discovery/draft/schedule/publish engines; backend contract renames; Flow B↔backlog mandatory coupling; public worker exposure; n8n activation; marking Story accepted / closing BL-038 by propose alone.

## Decisions

### D1 — Work areas replace scaffold+modal as primary path

**Choice:** Implement `DraftsIaWorkArea` and `BacklogWorkArea` mounted from `AppShell` when `activeWorkArea` is `drafts-ia` / `backlog`, patterned after `ArticulosWorkArea` (list + detail, mobile detail swap).

- Stop using `WorkAreaScaffold` as the primary content for these areas.
- Stop auto-opening modals on nav select as the primary workflow (`setFlowBDraftsOpen` / `setContentBacklogOpen` on select).
- Keep `FlowBPendingDraftsModal` / `ContentBacklogModal` only if needed for continuity tests or temporary dual-path during migration; prefer deleting primary dependency on them once work areas cover ACs. Shared hooks or extracted presentational sections are preferred over duplicating mutation logic.

**Why:** US-112 requires dense admin list/detail, not oversized modal-only routine work, while preserving first-class nav from US-106.

**Alternatives considered:** Keep modals and restyle scaffolds (fails dense work-area AC); embed full Flow B CMS (out of scope).

### D2 — Prefer existing Flow B + backlog endpoints; no new SoT

**Choice:** Reuse existing typed client methods for pending-approval drafts and editorial content backlog. Prefer **no new worker routes**. Additive read-only aggregation only if apply proves list fields or calendar-link needs cannot be met from current payloads — then backend contract tests are required.

**Why:** AC forbids broken contracts and prefers existing HTTP; BL-038 guidance avoids backend rewrites.

### D3 — Human-gate copy without second LinkedIn gate

**Choice:** Surface a short, persistent operator note on Drafts IA (list header and/or detail): approving/promoting the blog is the mandatory Flow B human gate onto Flow A; after promote, Flow A path reuse continues without a second mandatory LinkedIn review gate. Status labels remain honest (approved ≠ promoted ≠ Publicada en LinkedIn).

**Why:** Explicit US-112 AC; aligns with US-081 “no second mandatory LinkedIn gate.”

### D4 — Calendar / gap context links are navigation only

**Choice:** When draft sidecar exposes `target_week` / `empty_days` (or equivalent already returned), offer “Ver en Calendario” (or similar) that sets Calendario work area + appropriate day/week cursor using existing store helpers. Do not call discovery, generate-drafts, schedule-update, or LinkedIn publish from that link alone.

For backlog items with `target_date`, optionally navigate Calendario to that local day when useful — still navigation-only.

**Why:** Satisfies “link when data exists” without auto-mutation.

### D5 — Gap settings stay optional under Sistema / Tools

**Choice:** Do not move Gap settings into Drafts IA as a required dependency. Empty Drafts IA state MAY suggest checking Gap settings in Sistema as a next safe step. Gap settings modal/path remains US-076 territory.

**Why:** AC allows Gap settings in Sistema; Drafts/Backlog must not depend on Tools overflow discovery.

### D6 — Backlog filters are client-side on existing list

**Choice:** Filter status/priority/date in the frontend over `GET /editorial/content-backlog` results. Do not invent new filter query contracts unless apply proves server-side filtering is required for scale (unlikely for editorial backlog size).

**Why:** Smallest coherent change; preserves backend contract.

### D7 — Action Inbox deep-links select in-area when id known

**Choice:** When Inbox (or other callers) navigates to Drafts IA / Backlog with a draft_id / item_id, open the work area and select that row/detail when the entity is present after load. Missing id → work area list with optional not-found cue (mirror Artículos pattern).

**Why:** Preserves US-107 destination usefulness after modal primary path is removed.

### D8 — Evidence boundary

**Choice:** Vitest (`us112.*`) covers nav reachability, list/detail fields, approve/reject/promote, backlog create/update/reorder/filters, empty states, human-gate copy, mobile layout patterns (CSS/class or responsive test harness already used by US-108/US-111). Story accepted still requires operator desktop/mobile visual walkthrough for both areas. Do not mark BL-038 closed from Vitest alone.

**Why:** Matches product evidence AC and BL-038 sprint guidance.

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Dual-path modal + work area confuses operators | Make work area primary; remove auto-open-on-nav; retire modal as primary once tests updated |
| US-080/US-049/US-050/US-106 tests assert modal testids | Update helpers (`headerTools`) and tests to target work-area testids; keep behavior assertions |
| Copy accidentally implies LinkedIn gate after promote | Explicit negative assertion in Vitest + review of status strings |
| Calendar link overreaches into mutation | Navigation-only decision (D4); no schedule POSTs from link handlers |
| Scope creep into discovery/gap-trigger UI | Non-goals; Gap settings stay Sistema |

## Migration Plan

1. Land work areas behind existing nav ids (`drafts-ia`, `backlog`) — no route rename.
2. Update AppShell mounting; remove scaffold primary path.
3. Migrate tests from modal-primary helpers to work-area helpers.
4. Deploy with existing worker (no required API deploy if no additive routes).
5. Rollback: revert frontend assets; worker contracts unchanged.

## Open Questions

None that block propose. If apply discovers missing list fields for image presence or gap context, prefer deriving from existing summary payload before proposing an additive endpoint.
