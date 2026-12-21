# Proposal

## Why

La iteración anterior dejó la consola funcional, pero todavía conserva una carga de archivos basada en el stepper técnico anterior y una vista inicial que no coincide con el uso editorial diario. Los iconos de estado son difíciles de leer, el origen muestra nombres internos y el calendario de Inicio sigue sin ocupar/centrar correctamente el espacio disponible.

## What Changes

- Aumentar el tamaño y legibilidad de los iconos de Blog, LinkedIn y X.
- Mostrar `Human` para Flow A y `IA` para Flow B.
- Reemplazar el wrapper del upload por una zona drag-and-drop de un único `.md`.
- Validar el archivo automáticamente y agregarlo a la lista solo tras commit válido; no habrá dry-run, selector de modo ni información técnica vacía. La carga no lo programa en el calendario.
- Hacer que Inicio abra en vista mensual y centrar/ensanchar el calendario dentro de su contenedor.

## Capabilities

### New Capabilities

- `article-console-presentation`: legibilidad y defaults visuales de la consola editorial.

### Modified Capabilities

- `authority-manager-markdown-article-upload`: cambia la interacción de carga a validación/commit directo mediante drag-and-drop, sin dry-run en la UI y sin programar automáticamente el calendario.

## Impact

- Frontend React: `ArticulosWorkArea`, `ArticleUploadModal`, modelos de origen, calendario de Inicio y estilos compartidos.
- Worker/API: se reutilizan los endpoints multipart existentes; no se crea un segundo pipeline ni se cambia la fuente de verdad del calendario.
- Tests Vitest/pytest y documentación de estado del producto.
