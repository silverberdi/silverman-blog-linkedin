## 1. Product / OpenSpec

- [x] Register BL-040 in `docs/product/backlog.md`.
- [x] Register US-118 through US-126 in `docs/product/user-stories.md`.
- [x] Register BL-040 progress gates in `docs/product/progress-checklist.md`.
- [x] Create OpenSpec proposal, design, tasks, and spec deltas.
- [x] Validate OpenSpec strictly.

## 2. US-118 — Tailwind Foundation

- [x] Install/configure Tailwind for the existing React + TypeScript + Vite console.
- [x] Define dark theme tokens, semantic colors, spacing, typography, focus, radius, and responsive conventions.
- [x] Define reusable open-source/free component primitives and icon strategy.
- [x] Add visual-system documentation and CSS debt audit guard.
- [x] Add primitive/component tests.
- [x] Fix production UI Docker build so Tailwind/PostCSS configs are copied into the Vite build stage; audit now fails if they are missing.
- [ ] Add reference screenshots / visual walkthrough evidence.

## 3. US-119 — Shell and Navigation

- [x] Replace duplicated shell/sidebar/header patterns with a coherent responsive top app frame.
- [x] Remove the top-level LinkedIn route from primary nav unless a distinct job is defined.
- [x] Redesign account/session gate and account menu using Tailwind primitives.
- [x] Redesign footer/status/refresh/dry-run indicators completely.
- [x] Verify shell links resolve to functional destinations at focused test level.
- [x] Remove migrated AppShell/PrimaryNav/AccountMenu/ConfigBlockedScreen dependency on shell legacy class selectors.
- [x] Remove empty footer artifact from the live shell hotfix; full status/footer redesign remains pending.
- [x] Migrate calendar local toolbar and Week/Month switcher controls to Tailwind `Button` primitives instead of legacy `secondary` / `active-view` classes.
- [x] Replace primary nav pill/button visual treatment with text-only top navigation, accent underline, and text-only hover.
- [x] Normalize legacy `linkedin` work-area entries to Calendar so old links/routes do not land on a blank page after removing the duplicated LinkedIn page.
- [x] Keep the branded top menu sticky during scroll so navigation remains available in long operator views.
- [ ] Complete full visual walkthrough and migrate stale shell regression tests.

## 4. US-120 — Dashboard

- [x] Build responsive dashboard grid for health, risks, upcoming work, coverage, channel activity, and effectiveness readiness.
- [x] Replace passive/duplicated lists with prioritized action and trend components.
- [x] Add open-source charts/progress visuals for coverage/activity.
- [x] Add focused blocked/data-rich dashboard test fixture.
- [ ] Add healthy and empty dashboard fixtures plus visual walkthrough screenshots.
- [x] Remove migrated dashboard dependency on legacy layout CSS at component level.
- [x] Apply deployed layout hotfix so dashboard panels use stable Tailwind min-width/overflow constraints and cannot collapse into orphan columns.

## 5. US-121 — Metrics Readiness

- [x] Implement evidence-backed metric source states for Blog, LinkedIn, and X.
- [x] Ensure scheduled/pending content is excluded from performance metrics at dashboard copy/model level.
- [x] Add unavailable/manual/API-limited states.
- [ ] Add period labels and manual/import workflow.
- [ ] Add DeepSeek prompt safeguards for metric-derived suggestions.
- [x] Add tests for no invented reach/followers/engagement/effectiveness from schedule data.

## 6. US-122 — Actionable Alarms

- [ ] Normalize alarm model with severity, evidence, affected entity, channel, route, and action metadata.
- [x] Replace vague duplicate Inicio alarm CTAs with specific functional actions and destination context.
- [ ] Add repair/generate/correct/retry/cancel/reconnect/upload flows where existing backend support allows.
- [ ] Add bounded DeepSeek-assisted suggestion flow with explicit operator approval before mutation.
- [ ] Add no-broken-action and post-action-refresh tests.

## 7. US-123 — Calendar

- [x] Rebuild Month and Week outer frame with the same Tailwind controls and visual language while preserving existing scheduling actions.
- [x] Compact calendar control row and side/carousel-style previous/next icon controls.
- [x] Replace the duplicated handcrafted Week/Month grid mechanics with a shared FullCalendar Standard (MIT) dayGrid adapter; do not use Scheduler/Premium/license-key features.
- [x] Preserve Blog/LinkedIn/X badges, day agenda, item detail, overflow, density, and event action routing through the existing console workflows.
- [x] Remove remaining visible English/filler copy from Month empty/today/density states.
- [x] Add focused Week/Month regression coverage for FullCalendar Standard, Spanish copy, day agenda, overflow, density, and mobile-responsive CSS hooks.
- [x] Refine Month event density so cells show compact channel/time/status chips, detail lives in hover/modal, native browser tooltips do not cover the custom hover card, and mobile sizing avoids horizontal overflow.
- [ ] Remove migrated calendar legacy CSS.

## 8. US-124 — Artículos and Upload

- [x] Rebuild article list/detail as dense Tailwind data-grid/list-detail workflow.
- [x] Compact Markdown upload into modal/drawer/stepper while preserving US-113 behavior.
- [x] Add concise upload validation/result/error messages and pipeline actions.
- [x] Show Blog/LinkedIn/X distribution status distinctly.
- [ ] Remove migrated article/upload legacy CSS.

## 9. US-125 — Borradores IA, Reserva, Sistema

- [x] Rebuild Borradores IA as a purposeful draft workflow.
- [x] Rebuild Reserva as editorial inventory/backlog planning, not a duplicate schedule page.
- [ ] Rebuild Sistema as health/config/diagnostic control surface.
- [x] Add interim layout stabilization for Reserva and Sistema to prevent panel collapse while full US-125 rebuild remains pending.
- [x] Migrate Sistema summary, LinkedIn Health, X Health, and Recovery Center primary structures to shared Tailwind `Panel`, `MetricTile`, `Badge`, and `Button` primitives.
- [x] Add Recovery Center empty-state refresh fallback and update focused tests so Action Inbox / Artículos Recovery links land on functional Sistema detail.
- [x] Place Recovery Center in Sistema's top-right operational column on wide screens so the page uses available control-center space instead of pushing recovery below health panels.
- [x] Translate raw HTTP, network, authentication, and validation errors into Spanish operator copy with diagnostics disclosure.
- [ ] Remove migrated page legacy CSS.

## 10. US-126 — Quality Gates

- [x] Add route/link integrity tests for all primary nav and dashboard/action links.
- [ ] Add responsive visual tests/screenshots for all migrated surfaces.
- [ ] Add checks for clipped text, overlap, horizontal overflow, unreadable hover/selected states, and unexplained blank first-viewport regions.
- [x] Add CSS debt audit gate for migrated surfaces.
- [ ] Document how future OpenSpec UI changes must provide visual QA evidence.
