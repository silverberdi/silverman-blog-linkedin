# US-128 / US-118 visual QA — local workaround

Date: 2026-12-20  
Environment: Vite development server with `VITE_VISUAL_QA=true`  
Viewports: desktop browser default, laptop `1024x768`, tablet `768x1024`, and mobile `390x844`

## Workaround

The production UI remains fail-closed when `SILVERMAN_OPERATOR_UI_API_BASE_URL`
is absent. For local visual QA only, Vite development mode can use the guarded
`VITE_VISUAL_QA=true` path in `src/main.tsx`. That path injects an in-memory
Bearer session and `visualQaMockFetch.ts`; it is unavailable when
`import.meta.env.DEV` is false and does not alter production configuration.

## Evidence

- Desktop Week view rendered Blog, LinkedIn, and X items with local-time labels,
  channel badges, empty-day affordances, and no clipped calendar columns.
- Desktop Month view rendered the full December grid, compact event chips, and
  the custom empty-day states without layout shift.
- Mobile Month and Week at `390x844` rendered the calendar controls, day grid,
  compact chips, and item detail modal. `document.body.scrollWidth` and
  `document.documentElement.scrollWidth` were both `375`, below the `390px`
  viewport; no page-level horizontal overflow was observed.
- Mobile item detail exposed `Mover`, `Publicar ahora`, `Abrir Artículo`, and
  diagnostics controls without clipping.
- Laptop (`1024px`) and tablet (`768px`) checks kept document width within the
  viewport (`1009px` and `753px` respectively), with no page-level overflow.
- `npm run audit:visual-system` passed.
- Focused calendar/responsive Vitest: 21 tests passed.

## Remaining external evidence

The operator walkthrough and server deployment remain pending because they need
the configured UAT/production runtime and real worker credentials. This note is
local visual evidence only; it does not claim production acceptance.
