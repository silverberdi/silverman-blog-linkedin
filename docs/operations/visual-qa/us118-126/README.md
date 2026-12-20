# US-118–126 responsive visual evidence

Generated locally with deterministic mock data; these screenshots are not production/UAT evidence. Each surface has mobile (`390×844`) and desktop (`1280×900`) captures in both `healthy` and `empty` modes.

- Healthy mode: `*-healthy-mobile.png` and `*-healthy-desktop.png`.
- Empty mode: `*-empty-mobile.png` and `*-empty-desktop.png`.
- Surfaces: `inicio`, `calendario`, `articulos`, `borradores-ia`, `reserva`, `sistema`.

Commands:

```bash
npm run capture:responsive-evidence
VITE_VISUAL_QA_EMPTY=true npm run capture:responsive-evidence
```
