# Design

## Context

El paquete puede existir mientras todas sus variantes están en `pending`. La consola debe usar `publish_state` real, no `linkedin_package_ready`, para decidir si LinkedIn está publicado.

## Goals / Non-Goals

**Goals:**

- Representar `0/N` como pendiente, `1..N-1/N` como envío en progreso y `N/N` como completado.
- Mostrar el progreso con un badge compacto en la celda del canal.
- Mantener la evidencia de publicación basada exclusivamente en `published`/`completed`.

**Non-Goals:**

- No modificar estados persistidos ni publicar automáticamente.
- No convertir la existencia de un paquete en publicación confirmada.

## Decisions

- El worker devolverá `linkedin_published_count` y `linkedin_total_count`.
- El estado de canal será `in_progress` solo cuando el conteo publicado sea mayor que cero y menor que el total.
- La consola usará un color ámbar/advertencia para `in_progress`, blanco para `pending` y verde para `completed`.
- El badge mostrará `publicadas/total`; para campañas antiguas con cuatro variantes mostrará el total real, sin inventar tres.
