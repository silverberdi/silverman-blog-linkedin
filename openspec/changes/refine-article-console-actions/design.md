# Design

## Context

The previous article-management change added the worker operations and a grid with a lower detail panel. The next iteration is a focused console refinement; existing upload, publication, X-control, and scheduling APIs remain authoritative.

## Goals / Non-Goals

**Goals:** keep Artículos list-first, render safe Markdown for humans, make channel states actionable, and derive schedule controls from live Blog/LinkedIn/X evidence and enablement.

**Non-Goals:** no new publishing provider, no browser filesystem access, no X activation, and no change to LinkedIn safety rules.

## Decisions

### 1. Remove the lower detail panel from the primary route

Article details needed for diagnostics remain available through existing diagnostics surfaces, but Artículos itself will not render the large pipeline card. This keeps the grid as the operator's primary surface.

### 2. Render Markdown with a constrained renderer

Preview will parse Markdown into safe React elements, allow only safe `http`/`https` links, and escape raw HTML. A plain-text fallback remains for malformed content.

Alternative rejected: injecting arbitrary HTML from article content.

### 3. Use icon components with shared status metadata

Blog, LinkedIn, and X icons will share one status model and one action resolver. This prevents the UI from inferring action eligibility from color or label alone.

### 4. Make scheduling capability-driven

The modal consumes authoritative Blog publication evidence and X enablement. Blog becomes read-only after publication; LinkedIn remains editable if eligible; X is disabled until the existing X control reports enabled. No channel is silently scheduled from the browser.

### 5. Reuse the existing upload stepper as the creation component

`Crear nuevo` will be a dedicated component that owns file selection, preview validation, commit confirmation, and refresh. It will call the existing authenticated multipart endpoints rather than implement a second ingestion path.

## Risks / Trade-offs

- [Risk] Markdown rendering can create XSS if HTML is allowed → Mitigation: escape HTML, sanitize links, and use a constrained renderer.
- [Risk] Channel status can become stale after an immediate send → Mitigation: refresh the article projection after every mutation and display the worker response before changing state.
- [Risk] X enablement changes while the modal is open → Mitigation: re-check enablement on submit and fail closed if it changed.

## Migration Plan

1. Add focused frontend components and tests while preserving existing worker contracts.
2. Remove the lower detail panel from the Artículos route and rebuild the UI.
3. Run focused tests, build, and OpenSpec strict validation.
4. Push to `main`; GitHub Actions performs the production deploy.
5. Verify the live grid, preview, immediate-send guard, conditional schedule fields, and valid/invalid creation flows.
