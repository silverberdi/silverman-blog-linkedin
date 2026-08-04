## 1. Inspect and baseline

- [x] 1.1 Re-read US-106 ACs, this change’s proposal/design/delta spec, and hotspots `AppShell.tsx`, `ToolsMenu.tsx`, `AccountMenu.tsx`, `Filters.tsx`, `ItemDetail.tsx`, `EventModal.tsx`, `StatusSummary.tsx`, `models/supervision.ts` (`PUBLICATION_STATE_LABEL`), `FlowBPendingDraftsModal.tsx`, `ContentBacklogModal.tsx`, and `console.css` — confirm UI-only scope (no worker/auth/publication-contract work).
- [x] 1.2 Inventory Vitest entry points that assert English US-083 labels (`Scheduled`, `Waiting to send`, `Live on LinkedIn`, `Published on blog`, `Failed`, `Cancelled`), Tools-only Drafts/Backlog entry (`headerTools` / `us101`), or primary “Campaign” copy (`us083`, `us040m`, `us040e`, `us102`, `us076`, `us049`, `us050`, `us080`, cadence/sequence suites) so updates preserve capability assertions.

## 2. Primary navigation and work areas

- [x] 2.1 Add work-area / destination state for Inicio, Calendario, Artículos, LinkedIn, Drafts IA, Backlog, and Sistema; render app-style primary nav (desktop rail/sidebar or equivalent using available width — not a crowded single header dump).
- [x] 2.2 Wire Calendario to existing Week + Month + calendar operational chrome (ViewSwitcher, Filters, Refresh, dry-run/commit) and keep them operational.
- [x] 2.3 Wire LinkedIn destination so existing LinkedIn control-center capabilities remain reachable (schedule/EventModal actions); keep contextual item-detail reachability.
- [x] 2.4 Promote Drafts IA and Backlog to first-class destinations that open existing Flow B drafts / Content backlog capabilities without requiring Tools; keep Gap settings (and enablement detail) in Tools/Account overflow.
- [x] 2.5 Scaffold Inicio, Artículos, and Sistema as reachable operator-facing panels without implementing US-107 / US-108 / US-109 / US-110 / US-111 / US-112 depth.
- [x] 2.6 Implement mobile touch-friendly collapsible nav that does not hide critical session/system warnings; preserve US-100 AccountMenu and action-required session strip behavior; keep disclaimer/honesty on demand (not first-viewport dominant).

## 3. Operator language reframing

- [x] 3.1 Centralize Spanish primary publication/state labels (Programada, En espera de envío, Publicada en LinkedIn, Publicada en blog, Cancelada, Fallida, plus Bloqueada / Requiere atención / Procesamiento detenido where evidenced) in frontend helpers; preserve US-083 honesty semantics and wire values.
- [x] 3.2 Replace primary visible Campaign jargon with Artículo / Publicación LinkedIn / ID técnico / Estado del flujo on navigation, headings, filters, cards, primary buttons, and normal empty states; keep raw backend identifiers in diagnostics/advanced/tooltips/copy-to-debug/test IDs only.
- [x] 3.3 Update brand/header primary framing away from technical “LinkedIn supervision / Campaign” lecture tone toward Authority Manager operational product language without restoring a permanent authenticated educational strip.
- [x] 3.4 Preserve dark theme with modern spacing/hierarchy/controls in nav + work-area chrome (must not look like a legacy form/table skin).

## 4. Tests and docs

- [x] 4.1 Add Vitest (`us106.*`) for: seven primary nav destinations present; Calendario Week/Month reachability; LinkedIn controls reachable; Drafts IA and Backlog reachable without Tools; Campaign absent on primary surfaces; Spanish labels on primary publication states; session states remain distinct from content states.
- [x] 4.2 Update existing Vitest suites that hard-assert English US-083 strings or Tools-only Drafts/Backlog entry; keep capability/honesty assertions intact (do not weaken).
- [x] 4.3 Update `docs/CURRENT-STATE.md` to note US-106 navigation + language implemented (not Story accepted; later BL-038 stories still open). Do not mutate RUNTIME-STATE unless live flags change (they should not).
- [x] 4.4 Update `docs/product/progress-checklist.md` / user-story status only for gates actually demonstrated (e.g. work started / outcome demonstrated) — do **not** mark Story accepted or BL-038 closed.

## 5. Verify and business validation

- [x] 5.1 Run targeted Vitest for touched console tests; `git diff --check`; secrets audit on new/modified files.
- [x] 5.2 Confirm scope freeze: no US-107 Action Inbox content, no US-108 article admin, no US-109 recovery, no US-110 LinkedIn Health depth, no US-111 calendar upgrades, no US-112 deep Drafts/Backlog workflows, no worker route/auth allowlist/JWT/tunnel changes, no `campaign_id` rename, no `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` mutation, no n8n Execute Command.
- [x] 5.3 Business validation: authenticated desktop shows app-style nav with seven destinations discoverable in ~10 seconds; mobile collapsible nav keeps session/system warnings visible; Campaign banned on primary surfaces; Spanish labels honest; Drafts IA + Backlog first-class; Calendario/LinkedIn operational. **Note:** Story accepted still requires operator desktop/mobile visual walkthrough or screenshots beyond Vitest — leave Story accepted unchecked until that evidence exists.
