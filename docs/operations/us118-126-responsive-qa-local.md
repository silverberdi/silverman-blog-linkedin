# US-118–126 responsive QA — local evidence

Date: 2026-12-20  
Environment: Vite development server with `VITE_VISUAL_QA=true`  
Viewports: default desktop (`1080x?`) and mobile `390x844`

## Surfaces checked

Inicio, Calendario, Artículos, Borradores IA, Reserva and Sistema were opened
through the primary navigation in the local fixture.

## Evidence

- Desktop: each migrated surface opened a functional work area; document width
  stayed at `1065px` against a `1080px` viewport.
- Mobile: each migrated surface opened a functional work area; body and document
  widths stayed at `375px` against a `390px` viewport.
- No page-level horizontal overflow was observed in either viewport.
- Calendario retained its Week/Month shell and Artículos retained its list/detail
  route while switching surfaces.
- This is local fixture evidence only. It does not claim UAT/production
  acceptance, real provider credentials, or backend walkthrough completion.
