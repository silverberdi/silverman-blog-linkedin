# Change: Tailwind Operational Control Center and Visual System (US-118 through US-126)

## Why

Authority Manager is now responsible for the daily Silverman brand operation across Blog, LinkedIn, X, AI drafts, backlog/reserve, and system health. The current console still shows symptoms of accumulated UI work: duplicated navigation, fragile handcrafted CSS, uneven Spanish/English copy, weak dashboard value, broken or unclear action routes, large unexplained gaps, and layouts that collapse poorly.

The operator has explicitly requested a modern dark control center that uses the full potential of a modern web stack without months of redesign churn. This change turns that into a disciplined OpenSpec backlog: Tailwind becomes the visual foundation, each surface migrates with zero residual CSS debt, and the dashboard/alarm model becomes operationally useful instead of decorative.

## What Changes

- Register BL-040 / US-118 through US-126 in product backlog, user stories, and progress checklist.
- Add Tailwind CSS as the approved visual-system layer for the existing React + TypeScript + Vite console.
- Define open-source/free component and icon usage; paid Tailwind/UI kits are out of scope.
- Replace ad-hoc page layouts with reusable Tailwind app-shell, grid, card, badge, modal/drawer, alert, data-grid, chart, progress, and status patterns.
- Enforce a zero-debt migration rule: each migrated surface removes or retires its old competing CSS/layout path in the same story.
- Rebuild the global shell into one coherent branded responsive top navigation.
- Rebuild Inicio as a real operational intelligence dashboard with health, risks, activity, coverage, next actions, and effectiveness readiness.
- Define evidence-backed follower/interaction/effectiveness metric states so scheduled content is never confused with measured performance.
- Make alarms actionable with functional repair/correct/generate/provider workflows and bounded DeepSeek-assisted suggestions.
- Rebuild Calendar as the unified planning surface for Blog, LinkedIn, and X using Tailwind/open-source components.
- Rebuild Artículos/upload, Borradores IA, Reserva, and Sistema as purposeful dense control surfaces.
- Add link integrity, responsive visual QA, error-copy, and legacy CSS audit gates.

## Out of Scope

- Replacing React, TypeScript, or Vite.
- Using paid components, paid templates, paid Tailwind kits, or proprietary copied UI code.
- Scraping LinkedIn, X, Buffer, or other social networks for metrics.
- Claiming follower growth, engagement, reach, traffic, or effectiveness without provider/manual evidence.
- Changing Flow A, Flow B, LinkedIn, X/Buffer, cadence, sequence, publication guard, or n8n business behavior merely because a UI surface is migrated.
- Exposing the worker API publicly or weakening Google-authenticated front-only topology.
- Auto-applying DeepSeek suggestions without explicit operator approval.
- Keeping a separate LinkedIn top-level page unless a future story defines a distinct non-calendar/non-article job for it.

## Evidence

- `openspec validate modernize-authority-manager-tailwind-control-center-us-118-126 --strict`
- `openspec validate --specs --strict`
- Product docs updated: backlog, user stories, progress checklist.
- Future implementation evidence per story: build, focused frontend tests, responsive screenshots, link integrity tests, CSS debt audit, and operator walkthrough for each migrated surface.
