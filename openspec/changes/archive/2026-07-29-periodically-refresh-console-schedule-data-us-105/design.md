## Context

See proposal.md — Why. BL-037 apply order is US-103 → US-104 → **US-105**. US-103 and US-104 are **implemented** (not Story accepted): sequence projection + resolve/next-step UX consume schedule-visibility; calendars still refresh only on manual Refresh, view/month loads, or post-mutation `refreshAll`.

Existing store SoT already coordinates authenticated reads:

- `refreshAll` → `GET` pending-supervision + schedule-visibility for visible Week/Month months
- `loadScheduleForMonths` → schedule-visibility only (view navigation)
- Draft flags: `unsavedEditDraft`, `unsavedScheduleDraft` (EventModal / ScheduleEditor already warn on discard)
- Session: `applySessionFromError` / `sessionStateFromApiError` → `expired` / `forbidden` / `service_unavailable` with existing banner vocabulary; `canMutate` gated

Constraints: ADR-0001; refresh **reads only** (no browser publish-due cron); no second SoT; no enablement bypass; preserve US-103/US-104/US-020/US-083/US-087–US-089/BL-032/BL-036.

## Goals / Non-Goals

**Goals:**

- Documented periodic authenticated refresh of schedule-visibility + pending-supervision while session is authenticated and the console tab is open/visible.
- Fail closed: skip/pause ticks that would clobber unsaved editor/modal drafts.
- Quiet background refresh (no full-page loading spam / no celebratory ok banner every tick) with visible freshness (last-updated and/or quiet indicator).
- Auth failures during background refresh use existing session vocabulary; no mutable-looking idle UI.
- Manual Refresh unchanged and coexists.
- Vitest + CURRENT-STATE implemented-not-accepted for US-105 only.

**Non-Goals:**

- Browser-owned publish-due / auto-queue cron; new worker endpoints; US-020 evaluation changes; BL-036 chrome redesign; Story accepted / BL-037 closure by apply alone; marking US-103/US-104 Story accepted.

## Decisions

### D1 — Single SoT: extend `refreshAll`, do not invent a second reader

Periodic ticks MUST call the **same** coordinated store path as Manual Refresh (`refreshAll` or a thin wrapper that always hits pending-supervision + current-view schedule months via the typed client).

- **Do not** add a parallel fetch that writes a second in-memory model.
- **Do not** call publish-due, cancel, defer, or any mutation from the timer.
- View-only `loadScheduleForMonths` remains for Week/Month navigation; the periodic path is the coordinated refresh (both sources) so pending join + calendar stay aligned.

**Alternatives considered:** Separate schedule-only poll — rejected (pending join drifts; AC names both sources). Service worker / background sync — rejected (overbuilt; auth boundary already in-page). Server push — out of scope.

### D2 — Quiet refresh mode (preserve Manual Refresh UX)

Add an options flag on `refreshAll` (e.g. `{ quiet?: boolean; preserveActionBanner?: boolean }`):

| Mode | `loading` full-page / header disable | Status banner on success | Use |
|------|--------------------------------------|--------------------------|-----|
| Manual / post-mutation (default) | Current behavior (`setLoading(true)`) | Current ok/partial text | Header Refresh, mutations |
| Periodic (`quiet: true`) | Soft/quiet indicator only (or no global loading) | Do **not** overwrite with success ok every tick; still set warn/error on partial/failure | Timer |

On quiet success: update `lastScheduleRefreshAt` (ISO or epoch) and clear quiet-in-flight. On quiet failure: existing error banner + `applySessionFromError` as today.

Manual Refresh MUST remain a primary header control (US-101) and MUST still call non-quiet `refreshAll()`.

### D3 — Interval, visibility, and overlap policy

**Default interval:** **60 seconds** (document in code constant + CURRENT-STATE / operator-facing note). Spec requires a documented interval; 60s balances freshness vs worker load for a single-operator console.

**Gating — run a tick only when all hold:**

1. `sessionState === "authenticated"`
2. Document/tab is visible (`document.visibilityState === "visible"`) — “console is open” fails closed when the tab is hidden (pause; resume on `visibilitychange` without inventing catch-up publish)
3. No unsaved drafts: `!(unsavedEditDraft || unsavedScheduleDraft)`
4. No refresh already in flight (manual or quiet)
5. Auth/pairing not blocked (same gates that already prevent authenticated reads)

When gated off, **skip** the tick (do not queue a backlog of catch-up refreshes that would stampede on resume). On becoming visible + authenticated + clean drafts, the next interval (or one immediate deferred tick) MAY run — prefer one immediate refresh on return-to-visible if last successful refresh is older than the interval (optional polish; not required if interval alone meets AC).

**Alternatives considered:** 15s — noisier for worker. 5 min — too stale for due-window diagnosis. Refresh while draft open with merge — rejected (AC fail-closed toward drafts). Refresh and discard drafts — rejected.

### D4 — Unsaved-draft fail-closed

If EventModal edit panel or ScheduleEditor has dirty flags (`unsavedEditDraft` / `unsavedScheduleDraft`), periodic refresh MUST **skip** applying new snapshots for that tick.

- Do **not** auto-close modals.
- Do **not** overwrite local draft fields from a mid-edit snapshot replace.
- Open EventModal **without** dirty flags MAY still refresh (calendar chips/status update under the open modal is acceptable; if apply proves modal identity flicker, prefer also skipping while any EventModal is open — fail closed toward operator calm). **Default at apply:** skip only on dirty flags; keep modal open across quiet snapshot replace when identity still exists (same pattern as post-mutation `preserveActionBanner` refreshes). If identity vanishes after refresh, existing empty/missing item handling applies.

Gap settings / content backlog / Flow B draft modals are **not** schedule draft editors; they do not block schedule refresh unless apply discovers shared-store clobber (out of default scope).

### D5 — Auth expiry / forbidden during background refresh

Reuse existing paths:

- Quiet `refreshAll` catch → `applySessionFromError` → `expired` / `forbidden` / `service_unavailable`
- Existing session strip for action-required states (US-100); `canMutate` false
- Expired copy already preserves unsaved schedule drafts in memory — do not discard drafts solely because a quiet tick failed auth
- MUST NOT leave UI looking idle-authenticated/mutable after 401/403

Stop the periodic timer (or no-op all ticks) when session is not `authenticated` until the operator re-authenticates successfully.

### D6 — Freshness UX (stale vs fresh not mysterious)

Near existing header Refresh (without redesigning US-100/US-101 chrome):

- **Last updated** operator-local time (or relative “Updated just now / Nm ago”) from `lastScheduleRefreshAt`, `data-testid` for Vitest
- Optional quiet `aria-busy` / subtle “Updating…” while a quiet tick is in flight

Do not claim LinkedIn API published because data refreshed. Partial reads keep existing warn vocabulary.

### D7 — Testing, Visual DoD, docs

**Vitest (primary):**

- Authenticated + visible: after fake timers advance past interval, pending-supervision + schedule-visibility fetched (spy on client).
- Unauthenticated / expired: no periodic authenticated reads (or timer idle).
- Dirty draft flags: tick skipped; drafts preserved; snapshot not replaced mid-edit.
- Quiet success does not require Manual Refresh; Manual Refresh still works and remains in header.
- 401/403 on quiet tick → expired/forbidden vocabulary; not authenticated mutable idle.
- Overlap: in-flight refresh skips duplicate tick.
- Tab hidden: ticks paused (mock `visibilityState`).
- US-103 sequence indicator / US-104 open-blocker still render from refreshed model (smoke with fixture after quiet refresh).
- BL-036 chrome: Refresh still primary; AccountMenu / Tools / metrics not redesigned.

**Pytest:** none expected (no worker change).

**Visual DoD (Story accepted later):** authenticated console shows last-updated advancing without Refresh click; open schedule draft pauses refresh; after sign-out/expiry, no silent mutable UI; sequence/cadence indicators still visible after auto-refresh.

**Docs after apply:** CURRENT-STATE — US-105 **implemented** (not Story accepted); US-103/US-104 remain implemented-not-accepted; BL-037 open. Document the interval constant. Do not mark progress-checklist Story accepted by apply alone.

## Risks / Trade-offs

- **[Risk] Quiet snapshot replace while EventModal open without dirty flag confuses operator mid-read** → Mitigation: default allow; if flicker, fail closed to skip while modal open (design allows tighten).
- **[Risk] 60s feels slow for “due now”** → Mitigation: Manual Refresh remains; interval documented and adjustable via constant in a follow-up if operator requests (not env sprawl in this change unless already patterned).
- **[Risk] Timer continues after logout in memory** → Mitigation: gate on `sessionState === "authenticated"`; clear interval on unmount / session leave.
- **[Risk] Operators think refresh publishes due items** → Mitigation: copy/indicator is read-only freshness; no publish language; GLOSSARY honesty.
- **[Risk] Worker load from many open tabs** → Mitigation: pause when hidden; single-operator product; 60s interval.
- **[Trade-off] Skip-on-draft means calendar can go stale while editing** → Acceptable per AC fail-closed; last-updated stops advancing or shows “paused while editing” optional microcopy.
- **[Trade-off] No catch-up stampede on tab focus** → Prefer skip backlog; optional single deferred refresh if stale.

## Migration Plan

1. Approve this OpenSpec change → `/opsx-apply`.
2. Store quiet `refreshAll` + timer/visibility/draft gates + last-updated chrome + Vitest; rebuild static console assets.
3. CURRENT-STATE note: US-105 implemented, not Story accepted; BL-037 remains open; do not Story-accept US-103/US-104.
4. Deploy only with explicit approval; operator walkthrough + Visual DoD for Story accepted.
5. Rollback: revert console assets; no metadata schema or worker contract change.

## Open Questions

- None blocking. Exact last-updated microcopy (“Updated 12:04” vs “Nm ago”) and whether to skip all open EventModals (even clean) may be refined at apply if AC intent holds.
