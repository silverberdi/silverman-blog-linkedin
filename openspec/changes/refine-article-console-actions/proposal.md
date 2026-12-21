# Change: Refine Article Console Actions

## Why

La primera versión ya permite administrar artículos, pero todavía mezcla el listado con un panel técnico que no pertenece a esta pantalla y muestra el preview como Markdown crudo. Además, los indicadores de canal aún no son suficientemente accionables y el flujo de creación no termina de representar la carga validada como una operación editorial completa.

Este ajuste continúa BL-038 / US-108 y la superficie de planificación relacionada con US-111, corrigiendo la interacción concreta que el operador acaba de validar visualmente.

## What Changes

- Retirar de Artículos la tarjeta/panel inferior de detalle técnico.
- Renderizar el preview como contenido formateado, no como texto Markdown raw.
- Mover `Fecha` al inicio de la tabla y renombrarla `Creado`.
- Hacer que el estado blanco de Blog/LinkedIn/X sea accionable: al pulsarlo debe sugerir envío inmediato cuando el canal esté operativo y sea elegible.
- Usar iconos reconocibles para Blog, LinkedIn y X, manteniendo etiquetas accesibles y los colores acordados.
- Ajustar el modal de programación: si Blog ya está publicado, solo se edita LinkedIn; añadir X deshabilitado mientras X no esté operativo y habilitarlo automáticamente cuando la configuración lo permita.
- Crear un componente de “Crear nuevo” que seleccione un archivo, ejecute validaciones y, si pasan, agregue el artículo a la lista mediante el flujo de carga existente.

## Goals

- Mantener Artículos como una lista editorial limpia y orientada a acciones.
- Mostrar el contenido de forma comprensible para lectura humana.
- Evitar acciones imposibles o engañosas según el estado real de cada canal.
- Reutilizar el worker HTTP autenticado y el flujo de carga existente.

## Non-Goals

- No activar X ni cambiar Buffer.
- No cambiar reglas de cadencia, secuencia, OAuth o publicación real de LinkedIn.
- No crear un segundo pipeline de ingestión ni permitir acceso directo del navegador al filesystem.
- No eliminar la evidencia técnica del sistema; solo se retira de la vista principal y queda disponible en diagnósticos cuando sea necesario.

## Capabilities

### New Capabilities

- `article-console-actions`: experiencia editorial de listado, preview renderizado, estados accionables, programación condicional y creación validada.

### Modified Capabilities

- Ninguna. Se extiende la capacidad de consola sin cambiar los contratos canónicos de publicación.

## Impact

- Frontend React/AG Grid: columnas, iconos, modales y eliminación del panel inferior.
- Worker HTTP: proyección de acciones elegibles y respuesta de validación de carga, reutilizando endpoints existentes.
- Tests Vitest y pytest: preview renderizado, creación validada, acciones de estado y reglas de programación por canal.
