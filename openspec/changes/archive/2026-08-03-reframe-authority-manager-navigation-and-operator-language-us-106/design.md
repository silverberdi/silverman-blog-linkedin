## Context

See proposal.md — Why. Authority Manager today is a calendar-first LinkedIn supervision console (`frontend/linkedin-variant-supervision-console/`) with US-100 `AccountMenu`, US-101 `ToolsMenu` (Gap settings / Content backlog / Flow B drafts), Week+Month under `AppShell`, and English US-083 labels in `models/supervision.ts` (`PUBLICATION_STATE_LABEL`). BL-038 / US-106 is frontend/UI-only: introduce app-style primary navigation and Spanish operator language without worker contract changes. Later BL-038 stories (US-107–US-112) stay out of this change beyond destination scaffolding.

Authority: US-106 ACs (`docs/product/user-stories.md`); BL-038 (`docs/product/backlog.md`); CURRENT-STATE notes BL-038 planned/open, product docs only.

## Goals / Non-Goals

**Goals:**

- Primary nav for Inicio / Calendario / Artículos / LinkedIn / Drafts IA / Backlog / Sistema.
- First-class Drafts IA + Backlog; Week/Month under Calendario; LinkedIn controls still reachable.
- Scaffold Inicio / Artículos / Sistema destinations without claiming later stories.
- Spanish primary state labels + Artículo / Publicación LinkedIn / ID técnico / Estado del flujo; ban “Campaign” on primary surfaces.
- Desktop app-style nav; mobile collapsible nav that keeps session/system warnings visible.
- Vitest for nav + labels; operator visual walkthrough still required for Story accepted.

**Non-Goals:**

- US-107 Action Inbox content; US-108 Article admin; US-109 Recovery; US-110 LinkedIn Health depth; US-111 Calendar upgrades; US-112 Drafts/Backlog deep workflows.
- Worker routes, `campaign_id` renames, publication enablement mutation, auth/topology changes, n8n Execute Command.

## Decisions

### D1 — Work-area router inside the existing SPA (no new packages)

**Choice:** Add a lightweight work-area / destination model in the supervision store (or thin shell state) with values for the seven primary areas. `AppShell` renders primary nav + active work-area content. Calendario hosts existing Week/Month + StatusSummary. LinkedIn hosts the LinkedIn-focused supervision surface (calendar/list/chips already used for LinkedIn control center, or the same calendar filtered/contextualized—prefer reusing existing EventModal + schedule visibility without duplicating mutation logic). Drafts IA / Backlog open existing `FlowBPendingDraftsModal` / `ContentBacklogModal` as the work-area body (or full-panel equivalent). Inicio / Artículos / Sistema render honest scaffolding panels (“Próximamente” / short operator framing) stating later stories own depth.

**Why:** Smallest coherent diff; preserves BL-032 mutations; independently verifiable US-106.

**Alternatives considered:** React Router URL routes for every area (optional later; not required if in-app state + testids suffice); separate micro-frontends (rejected).

### D2 — Desktop sidebar / nav rail; keep header for contextual controls

**Choice:** On desktop, use a left nav rail (or equivalent app-style primary nav using available width) for the seven destinations. Keep brand lockup, env badge, Filters/Refresh/dry-run, enablement chip, and `AccountMenu` in a quieter top bar. Do not dump all seven destinations into the existing crowded `app-controls` row.

**Why:** Satisfies “MUST NOT cram every feature into one crowded header” and ~10s discoverability.

**Alternatives considered:** Mega-header with all nav buttons (rejected — crowded); tabs only under calendar (rejected — fails first-class Drafts/Backlog).

### D3 — Mobile collapsible nav that never eats session warnings

**Choice:** Collapsible hamburger / drawer for primary destinations on narrow viewports. Action-required `session-strip` and structural warn/error banners stay outside the drawer (always visible above content). Drawer may overlay content but must not replace or hide the session strip.

**Why:** US-106 mobile AC + US-100 action-required visibility.

**Alternatives considered:** Bottom tab bar for seven items (crowded/noisy on phone); hide session strip while menu open (rejected).

### D4 — Centralize operator label maps in the frontend model

**Choice:** Update `PUBLICATION_STATE_LABEL` / `publicationStateLabel` / related helpers in `models/supervision.ts` (and StatusSummary / Filters / EventModal / ItemDetail primary copy) to Spanish primary strings. Add a small operator-copy module or constants for Artículo / Publicación LinkedIn / ID técnico / Estado del flujo and attention labels (Bloqueada, Requiere atención, Procesamiento detenido) mapped from existing evidenced conditions only. Prefer UI mapping; no worker DTO rename.

**Why:** Single source for Vitest + chips; preserves wire values.

**Alternatives considered:** Ad-hoc string edits per component (rejected — drift); worker-returned Spanish labels (rejected — contract change).

### D5 — Campaign ban via primary-copy audit + tests

**Choice:** Replace primary “Campaign” strings (Filters label, ItemDetail/EventModal primary identity lines, empty states, brand “Flow A operations / LinkedIn supervision” heading toward operator product framing such as Silverman Authority Manager / operational areas). Keep `campaignId` in code, testids, and advanced diagnostics labeled **ID técnico**. Add Vitest that scans rendered primary chrome/fixtures for forbidden primary “Campaign” on listed surfaces.

**Why:** AC is about visible primary labels, not identifier renames.

**Alternatives considered:** Global string replace of `campaign` in source (rejected — breaks types/API); i18n framework (overkill for this story).

### D6 — ToolsMenu after US-106

**Choice:** Remove Drafts IA and Backlog as Tools-only primary path; keep Gap settings (and enablement detail if present) in Tools / Account overflow. Optionally leave secondary deep-links to Drafts/Backlog inside Tools for continuity, but tests must prove first-class nav works without opening Tools.

**Why:** US-106 supersedes US-101 Tools-only for those two destinations; Gap settings is not a primary BL-038 nav item.

**Alternatives considered:** Delete ToolsMenu entirely (rejected — Gap settings still secondary); keep Drafts/Backlog Tools-only plus nav aliases without moving (fails “no longer only through Tools”).

### D7 — Brand / first-viewport honesty

**Choice:** Replace permanent educational dominance with short work-area titles; keep ADR-0001 / pending≠live honesty in AccountMenu on-demand (US-100). Dry-run vs commit remains visible. Do not restore full-width authenticated lecture strip.

**Why:** Aligns US-100 + US-106 first-viewport constraints.

### D8 — Test strategy

**Choice:** New `us106.*.test.tsx` covering: seven nav labels present; navigate to each destination; Calendario Week/Month; Drafts IA / Backlog open without Tools; Campaign absent on primary surfaces; Spanish labels for pending/queued/published/completed/failed/cancelled; session strip still distinct. Update prior tests that hard-assert English US-083 strings or Tools-only Drafts/Backlog entry (`us083`, `us101`, `us040m`, `us102`, headerTools helpers, etc.) to Spanish / first-class nav without weakening capability assertions.

**Why:** Matches recent console OpenSpec evidence pattern (US-100–US-105).

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Large Vitest churn from English→Spanish labels | Centralize label helpers; update assertions to Spanish; keep honesty regexes on semantics |
| Scope creep into US-107/108 | Scaffolding panels only; tasks/spec non-goals; review diffs for Action Inbox / article list |
| Mobile drawer hides expiry | D3 — session strip outside drawer |
| Operators miss Tools path for Drafts | First-class nav is primary; optional Tools deep-link only |
| “Campaign” remains in error strings / diagnostics | Allowed in advanced/diagnostics; ban test scopes primary surfaces |
| Story accepted marked early | Explicit: Vitest ≠ Story accepted; need desktop/mobile walkthrough/screenshots |

## Migration Plan

1. Approve propose → `/opsx-apply` (frontend only).
2. Deploy separated UI image when operator requests (`authority.silverman.pro` / LAN `:8011`).
3. `/opsx-verify` → implementation commit → sync → archive (separate approvals).
4. Operator desktop + mobile visual walkthrough / screenshots before Story accepted.
5. Update CURRENT-STATE / progress only for demonstrated gates (not Story accepted by code alone).

Rollback: revert UI build; no data migration; worker contracts unchanged.

## Open Questions

None — ACs are complete; design choices above are sufficient to apply. Inicio default-landing behavior for post-login is owned by US-107; US-106 MAY land on Calendario or Inicio scaffolding as long as Inicio is reachable and later stories can make Inicio the default without rework of the nav model.
