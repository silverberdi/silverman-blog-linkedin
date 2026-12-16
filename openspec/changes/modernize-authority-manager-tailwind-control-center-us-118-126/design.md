# Design: Tailwind Operational Control Center

## Decision 1: Tailwind Is the Visual System, Not a Cosmetic Patch

The console remains React + TypeScript + Vite. Tailwind becomes the shared visual-system layer for layout, spacing, color, state, typography, responsiveness, and reusable component composition. Implementations must not keep expanding handcrafted CSS for migrated surfaces.

## Decision 2: Use Open-source Components and Icons

The UI may use free/open-source Tailwind-compatible primitives and open-source icon libraries such as Lucide. Paid component libraries, proprietary templates, or copied paid examples are not acceptable. Components must be accessible, keyboard-friendly, and dark-theme compatible.

## Decision 3: Zero-debt Surface Migration

Each US migrates a surface completely enough that it no longer depends on an unmanaged legacy layout path. Temporary coexistence is allowed only while a story is in progress. A story is not accepted if old CSS still controls the migrated visible layout or if a second design system remains active for that surface.

## Decision 4: Dashboard Is Operational Intelligence

Inicio must answer: what is healthy, what is active, what is at risk, what is scheduled, what channel needs work, and what effectiveness data exists. It is not an inbox dump and not a decorative statistics strip. It uses evidenced data and honest unavailable states.

## Decision 5: Evidence Before Effectiveness

Scheduled content is not performance. Buffer publish evidence is not X engagement. Blog publication is not blog traffic. Metrics must always cite a provider/manual source state and period. Unknown or unconfigured metrics are valid UI states and must not be represented as zero.

## Decision 6: Alarms Must Lead to Workflows

Every alarm action must route to a real workflow or explain precisely why no workflow is available. Vague duplicate actions like "resolver foco" and "abrir prioridad" must become specific verbs tied to repair, generate, correct, retry, cancel, reconnect, upload, or view diagnostics.

## Decision 7: DeepSeek Is a Bounded Assistant

DeepSeek may summarize evidence, propose a repair, draft replacement copy, or generate content only when prompted by an operator action. It cannot mutate content, schedule, provider state, or publication state without explicit confirmation through existing safe mutations.

## Decision 8: Calendar Owns Publication Planning

Calendar becomes the unified planning surface for Blog, LinkedIn, and X. A separate LinkedIn top-level page is removed unless a later story establishes a truly distinct LinkedIn job. Week and Month must share visual style, controls, and action semantics.

### Decision 8a: FullCalendar Standard Is Acceptable for Calendar Mechanics

The Calendar surface may use FullCalendar Standard (MIT) for Week/Month layout, day/event rendering, overflow handling, keyboard/click interaction, and mobile-friendly structure. Premium/Scheduler plugins, paid components, and license-key-gated features are out of scope. The console remains responsible for Spanish copy, dark theme styling, operator actions, agenda/detail routing, and existing backend guardrails.

## Decision 9: Page Purpose Over Page Count

Artículos manages article pipeline and channel distribution. Borradores IA manages generated drafts. Reserva manages editorial inventory/backlog. Sistema manages health/config/diagnostics. Pages that duplicate each other or route to blank shells fail the story.

## Decision 10: Visual QA Is a Product Gate

Responsive screenshots, link checks, route checks, no-clipped-text checks, no-overlap checks, and CSS debt audits are mandatory acceptance evidence. This is how the project avoids another cycle of visually functional but product-poor UI.
