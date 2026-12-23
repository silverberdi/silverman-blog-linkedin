# Proposal

## Why

Las publicaciones programadas quedan en `queued` porque producción no tiene un `refresh_token` utilizable, aunque la publicación está habilitada. El refresco automático ya existe en el worker, pero la operación no detecta ni recupera de forma verificable esta condición antes de que fallen los envíos.

## What Changes

- Asegurar que el despliegue configure y monte el almacén OAuth en la ruta efectiva que usa el worker.
- Hacer que el estado OAuth exponga claramente si falta el `refresh_token`, si requiere reautorización y cuál es la siguiente acción.
- Añadir un preflight operacional para que el proceso de publicación no quede en `queued` sin una razón visible.
- Reautorizar la cuenta de producción y verificar que el almacén persistido contiene `access_token`, `refresh_token`, expiración y `member_urn`.
- Reintentar únicamente las variantes que permanecen pendientes después de validar OAuth, conservando la idempotencia.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `linkedin-oauth-token-lifecycle`: hacer verificable y operable la recuperación OAuth en producción cuando falta o falla el refresh token.

## Impact

- Worker HTTP: diagnóstico OAuth, resolución de tokens y publicación de variantes debidas.
- Despliegue Docker: variables y montaje del almacén OAuth.
- Operación: reautorización única mediante el callback de LinkedIn y validación posterior.
- n8n no cambia de responsabilidad ni ejecuta comandos; seguirá llamando al endpoint HTTP del worker.

## Goals / Non-Goals

### Goals

- Restaurar el refresco automático real en producción.
- Evitar que una publicación pendiente parezca procesada cuando no hubo llamada válida a LinkedIn.
- Probar la recuperación antes de reintentar publicaciones.

### Non-Goals

- No cambiar la política editorial, las fechas programadas ni el guard de publicación.
- No crear un segundo flujo de publicación ni exponer secretos.
