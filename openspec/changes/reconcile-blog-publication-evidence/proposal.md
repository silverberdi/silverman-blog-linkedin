# Proposal

## Why

La tabla de Artículos está mostrando Blog como pendiente cuando la campaña ya contiene evidencia de publicación (`blog_publish.status=published`) y el post existe en el repositorio público del blog. Esto contradice la fuente canónica y hace parecer que LinkedIn fue publicado antes que el blog.

## What Changes

- Ajustar la proyección editorial para determinar el estado de Blog usando la evidencia de publicación del blog, no únicamente el estado general de la campaña.
- Mantener intactos los casos que ya muestran Blog y LinkedIn como realizados.
- Añadir cobertura de prueba para campañas con `blog_publish.status=published` en estados intermedios como `derivatives_pending`.
- Reconciliar la vista de producción para que los posts confirmados en `silverberdi/silverberdi.github.io@main` aparezcan como publicados en Blog.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `linkedin-variant-supervision-console`: la columna de estado Blog debe reflejar evidencia de publicación del blog aunque el ciclo de campaña continúe en un estado intermedio.

## Impact

- Afecta la proyección HTTP de campañas en `article_editorial_management.py` y sus pruebas.
- No cambia los contratos de publicación de LinkedIn, la interfaz de la tabla ni los datos del repositorio público del blog.
- No requiere n8n ni un nuevo endpoint; el worker seguirá siendo la fuente de datos de la consola.
