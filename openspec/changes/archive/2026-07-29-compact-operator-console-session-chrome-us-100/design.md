## Context

BL-035 (US-097–US-099) is Story accepted / closed: public UI at `https://authority.silverman.pro`, Google allowlist + operator JWT, private worker + same-origin hop. Operators now use the console daily, but authenticated chrome still renders a full-width `session-strip` with long educational copy from `sessionBannerText("authenticated")` in `AppShell.tsx`. That wastes viewport and pushes Week/Month down. **BL-036 / US-100** is the first apply-order story for shell polish (before US-101 header menus and US-102 mobile metrics).

Authority: US-100 ACs (`docs/product/user-stories.md`); BL-036 (`docs/product/backlog.md`); CURRENT-STATE notes BL-036 open / not implemented. Presentation-only — no worker route or auth-contract change.

## Goals / Non-Goals

**Goals:**

- Authenticated idle chrome: compact account control (avatar / initials / equivalent menu) with identity + clear session / sign-out.
- No permanent full-width educational session strip when `sessionState === "authenticated"`.
- Brief post-login success via existing `ToastHost` / `pushToast` (auto-dismiss); not a permanent banner.
- Action-required states (`anonymous`, `expired`, `forbidden`, `service_unavailable`) remain unmistakable (full-width or equally prominent session messaging + Sign in where needed).
- Honesty copy (ADR-0001 / pending ≠ LinkedIn API published) available on demand (menu detail / diagnostics), not first-viewport lecture.
- Preserve US-040D vocabulary, Google/JWT path, n8n API-key auth, LinkedIn enablement.

**Non-Goals:**

- US-101 secondary header action menus; US-102 StatusSummary mobile reflow.
- Auth allowlist / JWT / tunnel topology changes; publication-flag mutation; n8n Execute Command.
- Marking US-100 Story accepted by implementation alone.

## Decisions

### D1 — Bifurcate session chrome by state (authenticated vs action-required)

**Choice:** When `authenticated`, render compact account chrome in the app bar (or equivalent quiet header slot). When `anonymous` | `expired` | `forbidden` | `service_unavailable`, keep a prominent session strip / banner with existing action copy and Sign in / clear controls as today.

**Why:** Matches US-100 ACs 1–4 — compact when fine; unmistakable when action is required. Avoids hiding expiry/forbidden inside a menu that looks “signed in.”

**Alternatives considered:** Always compact menu for all states (rejected — fails “MUST NOT look like successful idle”); shrink educational text but keep full-width strip (rejected — still wastes viewport).

### D2 — Account menu as the clear-session surface

**Choice:** Compact trigger (initials from operator email when available via `GoogleOidcAuthProvider.getEmail()`, else a neutral “OP” / account glyph for API-key sessions). Menu contents: identity email or “Authenticated session”, Clear session / Sign out, optional “About supervision honesty” (or short ADR/disclaimer detail) on demand. Wire clear to existing `clearAuth`.

**Why:** Consumer-app pattern; satisfies AC2 and AC5 without new auth APIs.

**Alternatives considered:** Avatar image from Google profile (deferred — email initials are enough; no profile-photo dependency); always-visible Clear button next to chip without menu (weaker identity affordance).

### D3 — Shorten or relocate authenticated banner text; keep helper for action states

**Choice:** Stop rendering `sessionBannerText("authenticated")` as permanent primary chrome. Retain `sessionBannerText` for action-required states. Optionally add a short on-demand honesty string (menu / diagnostics) rather than deleting glossary-qualified language from the product.

**Why:** AC1 + AC5; avoids losing honesty content entirely.

**Alternatives considered:** Delete authenticated banner string only (acceptable minimal); keep long text in a dismissible permanent strip (rejected — still permanent chrome).

### D4 — Post-login success via existing toast host

**Choice:** On transition into `authenticated` (e.g. `?auth=ok` restore or successful sign-in path), `pushToast({ kind: "ok", text: "Signed in" })` (or equivalent brief copy). Reuse US-040H auto-dismiss (~4–6s) + manual dismiss. Do not add a second banner system.

**Why:** AC3; ToastHost already exists in AppShell.

**Alternatives considered:** No post-login feedback (allowed by MAY, but toast improves clarity); permanent success strip (rejected).

### D5 — Frontend-only; expose email through store when needed

**Choice:** No worker changes. If account chrome needs email, surface it from the AuthProvider through the supervision store (or a thin selector) without calendar/business-screen rewrites.

**Why:** Smallest coherent diff; API-key mode may lack email — fallback initials still satisfy “avatar, initials, or equivalent.”

### D6 — Scope freeze vs US-101 / US-102

**Choice:** Do not collapse Gap settings / Content backlog / Flow B drafts; do not reflow StatusSummary. Leave enablement chip as-is (US-101 may quiet it later).

**Why:** Apply order US-100 → US-101 → US-102; avoid mixed stories.

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Operators miss honesty reminders | On-demand menu/diagnostics entry; action-required banners still carry full copy |
| Expiry hidden in menu | D1 — action-required states keep prominent strip |
| Tests assert `.session-strip` always present | Update Vitest (e.g. `us040f`, auth/session tests) for authenticated absence vs action-required presence |
| Accidental US-101 scope creep | Tasks/spec non-goals; review diffs for header button row |
| Story accepted marked early | Propose/tasks forbid; checklist gates remain operator-owned |

## Migration Plan

1. Approve propose → `/opsx-apply` (frontend Vitest + CSS).
2. Deploy separated UI image when operator requests (public `authority.silverman.pro` / LAN `:8011`).
3. `/opsx-verify` → implementation commit → sync → archive (separate approvals).
4. Operator walkthrough before Story accepted.

Rollback: revert UI build; no data migration; auth contracts unchanged.

## Open Questions

None — ACs are complete; design choices above are sufficient to apply.
