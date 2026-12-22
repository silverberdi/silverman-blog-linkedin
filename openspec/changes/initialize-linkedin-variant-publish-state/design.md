# Design

## Context

`generate_linkedin_package` persiste `variants[]` sin `publish_state`, mientras `schedule_article` exige estados `pending`, `queued` o `scheduled` antes de delegar en `schedule_linkedin_distribution`. El paquete queda generado pero no programable.

## Goals / Non-Goals

**Goals:**

- Hacer que el contrato de paquete generado sea inmediatamente programable.
- Mantener `pending` como único estado inicial; la publicación posterior conserva sus transiciones existentes.
- Reparar de forma segura la campaña ya afectada usando evidencia de artefactos y hashes.

**Non-Goals:**

- No publicar en LinkedIn durante la generación.
- No cambiar la política de cadencia ni los horarios.
- No modificar n8n ni introducir otra fuente de estados.

## Decisions

- `_variant_metadata_entry` incluirá `publish_state: pending`.
- La recuperación de artefactos huérfanos también generará entradas `pending`.
- Los retornos idempotentes de un paquete válido normalizarán entradas sin estado y persistirán el cambio antes de responder.
- La reparación operativa validará que cada archivo exista y coincida con `derivative_content_sha256` antes de escribir.

## Risks / Trade-offs

- Una campaña antigua con artefacto válido podrá quedar programable aunque nunca hubiera tenido estado; esto es precisamente la reparación buscada.
- No se inferirá `pending` para archivos sin metadatos o con hash incorrecto.
