# Change: Improve Article Editorial Management

## Why

La administración actual muestra datos técnicos donde el operador necesita tomar decisiones editoriales. `Ver preview` no muestra el artículo, `Editar` no edita el contenido y la programación no permite controlar de forma clara Blog y LinkedIn respetando su dependencia.

Este cambio aterriza la intención de BL-038, especialmente US-108 (administración de artículos) y US-111 (superficie de planificación), para que la consola opere sobre el contenido real y no sobre una consola de metadatos.

## What Changes

- `Ver preview` mostrará el contenido legible del artículo, incluyendo título, cuerpo y metadatos editoriales relevantes; no mostrará JSON crudo ni una consola técnica.
- `Editar` abrirá el contenido Markdown en un editor utilizable y permitirá guardar cambios con validación y control de concurrencia.
- `Eliminar` eliminará el artículo/campaña seleccionada mediante confirmación explícita y dejará la operación reflejada en la lista y en el calendario.
- La acción de calendario abrirá un modal para elegir fecha y hora de publicación del Blog y de LinkedIn.
- El modal impedirá programar LinkedIn antes de la fecha/hora del Blog y mantendrá las fechas en la zona horaria del operador, guardándolas en UTC.
- La columna de estado mostrará tres indicadores independientes: Blog, LinkedIn y X, con blanco = pendiente, rojo = fallido, verde = realizado y gris = canal no operativo.
- Se eliminará la columna `Canal`.
- La columna `Fecha` mostrará la fecha de creación del artículo en la aplicación, no la fecha de publicación.
- Se añadirá una columna `Flujo` con `Flujo A` o `Flujo B`.
- X permanecerá visible como no operativo y no bloqueará Blog ni LinkedIn.

## Goals

- Hacer que cada acción de la tabla corresponda a una acción editorial comprensible.
- Permitir administrar contenido y programación desde la consola sin SSH, JSON crudo ni n8n.
- Mantener separados los estados de Blog, LinkedIn y X, sin afirmar publicaciones que no tienen evidencia.

## Non-Goals

- No activar X ni cambiar Buffer como proveedor.
- No modificar las reglas de cadencia, secuencia o publicación real de LinkedIn.
- No introducir n8n Execute Command ni un segundo pipeline de Flow A.
- No convertir la fecha de creación en una fecha editable.

## Capabilities

### New Capabilities

- `article-editorial-management`: preview, edición, eliminación, proyección de estados por canal, origen de flujo y programación editorial controlada desde la consola.

### Modified Capabilities

- Ninguna. La nueva capacidad consumirá y extenderá los contratos existentes sin cambiar silenciosamente las reglas canónicas de Flow A, calendario o publicación de LinkedIn.

## Impact

- Worker HTTP: nuevos contratos autenticados para leer/guardar contenido, eliminar un artículo y guardar el plan Blog/LinkedIn con validaciones de orden e idempotencia.
- Consola React: nueva experiencia de preview/editor, modal de programación y columnas de artículos simplificadas.
- Persistencia: reutilización de la base de calendario y metadatos de campaña existentes; no se usará el navegador como fuente de verdad.
- Tests: cobertura de seguridad, validación de contenido, concurrencia, orden Blog → LinkedIn, estados por canal y walkthrough visual.
