## Context

US-100 compact authenticated session chrome is implemented (not Story accepted): `AccountMenu` in the app bar; no permanent educational `session-strip` when authenticated. CURRENT-STATE records that US-101 / US-102 are not started. The header in `AppShell.tsx` still renders Gap settings, Content backlog, and Flow B drafts as peer `icon-button`s beside Week/Month, Filters, Refresh, and dry-run; mobile CSS (`.app-controls > button { width: 100% }`) turns that peer row into a full-width button stack. The `enablement-chip` still shows long copy (“Publish guard on — console supervises only”). See proposal.md for motivation. Presentation-only — no worker route or auth-contract change.

Authority: US-101 ACs (`docs/product/user-stories.md`); BL-036 (`docs/product/backlog.md`); apply order US-100 → US-101 → US-102.

## Goals / Non-Goals

**Goals:**

- Primary-visible: Week/Month, Filters, Refresh, dry-run vs commit.
- Secondary behind overflow / More / Tools: Gap settings, Content backlog, Flow B drafts (modals still open).
- Quiet enablement / publish-guard prose (short chip, tooltip, and/or menu detail) — not a large permanent header chunk.
- Env badge stays in brand lockup; US-100 `AccountMenu` preserved.
- Vitest for primary vs secondary; CURRENT-STATE update for implemented US-101 only (not Story accepted).

**Non-Goals:**

- US-100 redesign / restoring educational session strip; US-102 StatusSummary reflow.
- Auth allowlist / JWT / tunnel; `SILVERMAN_LINKEDIN_PUBLICATION_ENABLED` mutation; n8n Execute Command.
- Marking US-101 / BL-036 Story accepted by implementation alone.

## Decisions

### D1 — Overflow / Tools menu for secondary actions

**Choice:** Add a header overflow control (label **Tools** or **More**) patterned after `AccountMenu` (trigger + panel, Escape / outside-click close). Menu items open existing Gap settings, Content backlog, and Flow B drafts modals via the same open-state setters in `AppShell`. Remove those three as permanent peer buttons in `.app-controls`.

**Why:** Satisfies US-101 AC2; reuses proven menu interaction; smallest coherent diff vs inventing a second nav pattern.

**Alternatives considered:** Nest secondary items inside `AccountMenu` (rejected — mixes session identity with operational tools); keep peer buttons on desktop only / collapse only on mobile (rejected — AC asks for menu pattern, not responsive duplication of three full buttons).

### D2 — Preserve stable modal open testids; update entry path

**Choice:** Keep `data-testid`s on the menu item controls that open each modal (`header-gap-settings-btn`, `header-content-backlog-btn`, `header-flow-b-drafts-btn`) so capability tests can find them after opening Tools/More. Add a Tools trigger testid (e.g. `header-tools-btn`). Update existing Vitest flows that assumed peer buttons were always visible to open the overflow first.

**Why:** Avoids weakening modal capability assertions; clear migration for `us076` / `us049` / `us050` / `us080`.

**Alternatives considered:** New testids only (more churn); keep invisible peer buttons in DOM for tests (rejected — cheats the AC).

### D3 — Quiet enablement chip without losing on/off honesty

**Choice:** Shorten visible chip label to a compact status (e.g. “Guard on” / “Guard off” or icon+short word) and keep the longer publish-guard explanation in `title` tooltip and/or a Tools menu detail line. Do not restore a full-width enablement banner. Do not mutate worker enablement.

**Why:** AC3 — long prose must not dominate the header; US-040H already established quiet chip over green banner.

**Alternatives considered:** Move enablement entirely into Tools with no chip (weaker at-a-glance safety); leave long sentence chip (fails AC3 on mobile where chip is `max-width: 100%`).

### D4 — Primary row layout and mobile CSS

**Choice:** After removing secondary peer buttons, keep primary controls in `.app-controls` as a single scannable row (wrap allowed). Adjust mobile rules so Tools/More is one compact control, not three full-width secondary buttons. Do not reflow `StatusSummary` (US-102).

**Why:** AC1 + AC2; fixes the full-width peer-button gauntlet without touching metrics.

### D5 — Frontend-only; preserve US-100 and env badge

**Choice:** No worker changes. Leave `AccountMenu` and action-required `session-strip` behavior unchanged. Env badge remains in `.brand-lockup` (`deployment-environment-badge`).

**Why:** AC4 + AC7; apply-order isolation from US-100/US-102.

### D6 — Docs and product status language

**Choice:** After apply, CURRENT-STATE notes US-101 chrome **implemented** (not Story accepted). Progress checklist may mark work started / demonstrated only when outcomes shown. Do not mark Story accepted or BL-036 closed.

**Why:** Matches engineering + product gate discipline used for US-100.

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Operators cannot find Gap / backlog / Flow B | Clear Tools/More label; Vitest + existing modal tests via overflow path |
| Enablement on/off less obvious | Short chip + tooltip / menu detail; keep on/off color cue |
| Accidental US-100 regression | Spec + tasks forbid restoring educational strip; keep AccountMenu tests green |
| Accidental US-102 scope | Do not touch StatusSummary layout |
| Story accepted marked early | Propose/tasks forbid; checklist remains operator-owned |

## Migration Plan

1. Approve propose → `/opsx-apply` (frontend Vitest + CSS).
2. Deploy separated UI image when operator requests.
3. `/opsx-verify` → implementation commit → sync → archive (separate approvals).
4. Operator walkthrough before Story accepted.

Rollback: revert UI build; no data migration; auth/enablement contracts unchanged.

## Open Questions

None — ACs are complete; design choices above are sufficient to apply.
