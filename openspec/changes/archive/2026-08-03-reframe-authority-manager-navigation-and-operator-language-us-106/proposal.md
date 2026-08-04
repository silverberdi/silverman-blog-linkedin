## Why

Silverman Authority Manager is publicly reachable with Google auth and working LinkedIn control-center capabilities (BL-032 / BL-036 / BL-037), but it still reads like a technical supervision surface: “Campaign” / `campaign_id` dominate primary copy, Drafts IA and Backlog live behind Tools-only access, and there is no app-style primary navigation for the editorial operation. **BL-038 / US-106** is the first apply-order story to reframe navigation and operator language so a new operator can find Calendar, LinkedIn publications, AI drafts, Backlog, and System health within ~10 seconds—without renaming backend contracts or implementing later BL-038 stories.

## What Changes

- Introduce app-style **primary navigation** for at least: **Inicio**, **Calendario**, **Artículos**, **LinkedIn**, **Drafts IA**, **Backlog**, **Sistema**.
- Keep existing Week + Month calendar reachable and operational under **Calendario**.
- Keep existing LinkedIn control-center capabilities (honest status, EventModal actions, cadence/sequence supervision) reachable under **LinkedIn** and from contextual item details.
- Promote **Drafts IA** (Flow B pending drafts) and **Backlog** (editorial content backlog) from Tools-only / secondary overflow into first-class navigation destinations (or equally visible work-area entry points). Existing modal/list capabilities remain; deep workflow upgrades stay in US-112.
- Scaffold **Inicio**, **Artículos**, and **Sistema** as reachable destinations with operator-facing labels; do **not** implement Action Inbox content (US-107), Article administration (US-108), Recovery Center (US-109), LinkedIn Health depth (US-110), Calendar operational upgrades (US-111), or Drafts IA/Backlog deep workflows (US-112).
- Replace primary visible campaign jargon with operator language:
  - **Artículo** = campaign/blog-post record
  - **Publicación LinkedIn** = LinkedIn variant
  - **ID técnico** = `campaign_id` (secondary / diagnostics)
  - **Estado del flujo** = campaign lifecycle state (secondary / diagnostics)
- Ban **“Campaign”** as a primary visible label in navigation, page headings, filters, cards, primary buttons, and normal empty states.
- Keep raw backend identifiers (`campaign_id`, `variant_id`, `publish_state`, `operator_supervision`, etc.) only in diagnostics, advanced details, tooltips, copy-to-debug, or test IDs.
- Use Spanish operator-visible state labels on primary surfaces: **Programada**, **En espera de envío**, **Publicada en LinkedIn**, **Publicada en blog**, **Cancelada**, **Fallida**, **Bloqueada**, **Requiere atención**, **Procesamiento detenido** — preserving US-083 honesty (En espera de envío ≠ Publicada en LinkedIn; Publicada en blog ≠ Publicada en LinkedIn).
- Keep session states unmistakable and separate from content/system states: unauthenticated, authenticated, expired, forbidden, service unavailable (US-100 / US-040D vocabulary preserved).
- Desktop: app-style navigation using available width; do not cram every feature into one crowded header.
- Mobile: touch-friendly collapsible navigation that does not hide critical session/system warnings.
- Do not let long educational/disclaimer text dominate the first viewport; details remain on demand (US-100 AccountMenu pattern preserved).
- Preserve dark theme with modern spacing/hierarchy/controls; must not look like a legacy form/table skin.
- Add Vitest coverage for navigation presence + label reframing; Story accepted still requires operator desktop/mobile visual walkthrough or screenshots.

### Goals (US-106 acceptance criteria)

1. Primary navigation exposes Inicio, Calendario, Artículos, LinkedIn, Drafts IA, Backlog, and Sistema.
2. Week and Month calendar remain reachable and operational from Calendario.
3. Existing LinkedIn publication controls remain reachable from LinkedIn and contextual item details.
4. Flow B drafts and editorial backlog are first-class destinations (not Tools-only).
5. Primary labels use Artículo / Publicación LinkedIn / ID técnico / Estado del flujo as specified.
6. “Campaign” MUST NOT appear as a primary visible label on the listed surfaces.
7. Raw backend identifiers remain diagnostics/advanced/tooltip/test-id only.
8. Operator-visible states use the Spanish plain labels listed above; session states stay separate and unmistakable.
9. UX: ~10-second discoverability of Calendar / LinkedIn / Drafts IA / Backlog / Sistema on desktop; desktop app-style nav; mobile collapsible nav without hiding critical warnings; disclaimer text not permanently dominant; dark modern visual quality.
10. No backend contracts, `campaign_id` format, publication rules, cadence/sequence/density logic, auth topology, n8n workflows, or `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` changes.
11. Evidence: Vitest for navigation + language replacement + reachability; operator visual walkthrough/screenshots required before Story accepted.

### Non-goals / intentionally excluded

| ID | Exclusion |
|----|-----------|
| **US-107** | Action Inbox content beyond Inicio destination scaffolding |
| **US-108** | Artículos administration (list/detail/pipeline) beyond destination scaffolding + language |
| **US-109** | Recovery Center |
| **US-110** | LinkedIn Health depth beyond Sistema scaffolding / LinkedIn reachability |
| **US-111** | Calendar operational upgrades (agenda, coexistence polish beyond keeping Week/Month) |
| **US-112** | Drafts IA / Backlog deep list/detail workflows beyond first-class reachability + language |
| **Backend** | Renaming `campaign_id`, new SoT schemas, worker contract changes, publication enablement mutation |
| **Auth / topology** | Google allowlist, operator JWT, Cloudflare Tunnel, public worker exposure |
| **n8n** | Execute Command (ADR-0001); workflow activation |
| **Closed BLs** | Reopening BL-032 / BL-035 / BL-036 / BL-037 / etc. |
| **Story accepted** | Marking US-106 / BL-038 Story accepted or closed by propose alone |

## Capabilities

### New Capabilities

<!-- None — navigation + language reframing extends the existing supervision console capability. -->

### Modified Capabilities

- `linkedin-variant-supervision-console`: Require app-style primary navigation for Inicio / Calendario / Artículos / LinkedIn / Drafts IA / Backlog / Sistema; promote Drafts IA and Backlog out of Tools-only; reframe primary operator language from Campaign jargon to Artículo / Publicación LinkedIn / ID técnico / Estado del flujo; use Spanish operator-visible state labels while preserving US-083 honesty and session-state separation; constrain desktop/mobile chrome so navigation is discoverable without crowding or hiding critical warnings.

## Impact

- **Frontend (`frontend/linkedin-variant-supervision-console/`):** Primary hotspots `AppShell.tsx`, `ToolsMenu.tsx`, `AccountMenu.tsx`, brand/header chrome, view routing (Week/Month + new work-area destinations), `Filters.tsx` / `ItemDetail.tsx` / `EventModal.tsx` / `StatusSummary.tsx` primary labels, `models/supervision.ts` (`PUBLICATION_STATE_LABEL` / helpers), Flow B drafts + Content backlog entry points, `console.css` for nav layout (desktop rail/sidebar or equivalent + mobile collapse).
- **Worker / APIs:** None expected — UI/presentation mapping only; no new routes; no auth or publication-contract change. Prefer UI-side label maps over worker helpers.
- **Tests:** New Vitest (e.g. `us106.*`) for nav presence, Campaign ban on primary surfaces, Spanish state labels, reachability of Calendario / LinkedIn / Drafts IA / Backlog / Sistema; update existing tests that assert English US-083 primary strings or Tools-only Drafts/Backlog entry.
- **Docs after apply:** CURRENT-STATE note that US-106 nav + language is implemented (not Story accepted until operator visual walkthrough); progress-checklist may mark work started / demonstrated only when outcomes are shown.
- **Out of scope code:** Action Inbox (US-107), Article admin (US-108), Recovery (US-109), LinkedIn Health (US-110), Calendar upgrades (US-111), Drafts/Backlog deep workflows (US-112).

## Backlog / story mapping

| ID | Role in this change |
|----|---------------------|
| **BL-038** | Parent epic — Modernize Silverman Authority Manager Into a Real Operational Console |
| **US-106** | **In scope** — Reframe Navigation and Operator Language (this change) |
| **US-107–US-112** | Out of scope — deferred (apply order US-106 → US-107 → US-108 → US-110 → US-109 → US-111 → US-112) |
| **BL-032 / BL-036 / BL-037** | Prerequisites closed — capabilities preserved and reachable, not reopened |
| **US-083** | Honesty semantics preserved; primary visible labels reframed to Spanish equivalents |
| **US-100 / US-101** | AccountMenu + Tools patterns preserved where still relevant; US-106 nav supersedes Tools-only for Drafts IA and Backlog |
