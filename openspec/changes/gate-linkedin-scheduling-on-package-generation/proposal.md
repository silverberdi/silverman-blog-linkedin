# Proposal

## Why

La acción de calendario permite intentar programar LinkedIn aunque la campaña todavía no tenga paquete ni variantes generadas. En ese estado la fecha no puede producir una programación válida, así que la interfaz debe guiar primero la generación del paquete.

## What Changes

- Detectar en Artículos/Calendario cuándo Blog está publicado pero no existe paquete o variante LinkedIn.
- Reemplazar la edición de fecha por una acción **Generar paquete LinkedIn** en ese estado.
- Habilitar fecha y hora de LinkedIn solo después de una generación exitosa con variantes persistidas.
- Hacer que el backend rechace explícitamente la programación cuando no existen variantes, con un error accionable.
- Refrescar la fila y el calendario después de generar el paquete.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `linkedin-variant-supervision-console`: el flujo de acciones de calendario debe separar generación de paquete y programación.

## Impact

- Afecta `ArticulosWorkArea`, el modal de programación, el cliente HTTP y `schedule_article`.
- Reutiliza `POST /generate-linkedin-package`; no crea una segunda ruta de generación.
- Cambia únicamente la disponibilidad y validación de acciones; no publica automáticamente en LinkedIn.
