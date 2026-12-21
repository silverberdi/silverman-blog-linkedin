# Proposal

## Why

La política actual de distribución de LinkedIn es demasiado compleja para el operador y no coincide con el ritmo editorial que queremos mantener: usa variantes separadas por varios días, reglas de densidad y desplazamientos que pueden dejar el calendario en un estado difícil de explicar. Además, el botón Calendario solo solicita una fecha aislada aunque el resultado real debe ser una secuencia coherente de publicaciones.

Necesitamos una política semanal simple, predecible y operable: dos artículos de Flow A durante la semana, al menos uno de Flow B el viernes, y exactamente tres publicaciones de LinkedIn por artículo en el día elegido y los dos días siguientes, con horas variables pero deterministas.

## What Changes

- Definir una cadencia editorial semanal normativa: Flow A el lunes y miércoles; Flow B el viernes, con tolerancia operativa para que el sistema mantenga al menos un artículo Flow B por semana sin pisar publicaciones de blog.
- Sustituir la distribución de cuatro variantes separadas por tres días por un paquete de exactamente tres publicaciones de LinkedIn por artículo, programadas en el día ancla y los dos días calendario siguientes.
- Cambiar el contrato de programación para que el operador seleccione una sola fecha y hora inicial de LinkedIn; el worker calculará y devolverá las otras dos fechas y horas.
- Generar horas pseudoaleatorias, estables e idempotentes por campaña y posición de publicación, evitando minutos `00`, `30` y `45`.
- Exigir que cada publicación de LinkedIn incluya el enlace al artículo del blog y la imagen generada asociada.
- Aplicar la misma regla de tres publicaciones a Flow A y a Flow B una vez que Flow B haya superado su aprobación de blog y entre al camino común de publicación.
- Definir el contenido de Flow B para temas de ingeniería de software, IA, metodologías ágiles, arquitectura y tendencias de industria; en inglés claro, profesional y concreto, con fuente explícita cuando se use un estudio o publicación.
- Actualizar los contratos HTTP del worker, la orquestación n8n y el cliente/modal del calendario para mostrar la secuencia calculada, validar que LinkedIn no preceda al blog y guardar la programación como una operación atómica.
- Retirar de la política activa las reglas incompatibles de cuatro variantes, separación mínima de 72 horas por campaña y desplazamiento por densidad como mecanismo primario de planificación; las protecciones de publicación, idempotencia, estado y fallos siguen vigentes.

## Goals

- Hacer que el calendario sea entendible antes de guardar una programación.
- Mantener una única fuente de verdad para la secuencia de LinkedIn en el worker.
- Evitar duplicados y cambios de horario en reintentos.
- Conservar la frontera n8n → worker HTTP y no introducir Execute Command.
- Mantener la aprobación humana de Flow B antes de publicar, sin crear una segunda ruta de publicación.

## Non-goals

- No habilitar X ni cambiar su estado operativo.
- No implementar una nueva API de publicación de LinkedIn ni cambiar el guard de habilitación existente.
- No convertir Flow B en publicación automática antes de la aprobación del blog.
- No añadir un CMS de revisión por variante, analítica de rendimiento ni un planificador temático independiente.
- No cambiar la infraestructura de despliegue ni activar workflows n8n en producción como parte de este cambio.

## Capabilities

### New Capabilities

- `weekly-editorial-linkedin-scheduling`: política semanal y secuencia de tres publicaciones de LinkedIn por artículo, incluyendo reglas de hora, contenido y contratos de planificación.

### Modified Capabilities

- `editorial-canon`: sustituir la política editorial y de distribución de LinkedIn, manteniendo las reglas de calidad, fuentes, enlaces e imagen.
- `linkedin-distribution-scheduling-model`: cambiar el número de publicaciones, offsets, ancla, idempotencia y respuesta calculada del scheduler.

Las especificaciones de cadencia, ventanas, Flow B y n8n se consumirán como dependencias del nuevo contrato; cualquier contradicción detectada durante el diseño deberá resolverse mediante la actualización correspondiente antes de aplicar el cambio.

## Impact

- Worker Python: `linkedin_distribution_schedule.py`, `article_editorial_management.py`, modelos de respuesta y endpoints de generación/programación.
- Frontend: `ArticleScheduleModal`, tipos del API y vista de calendario para seleccionar un ancla y previsualizar las tres publicaciones.
- n8n: payloads de Flow A y cualquier llamada de Flow B que consuma la programación común; siempre mediante HTTP Request.
- Tests: contratos de API, idempotencia, fechas consecutivas, generación de horas, contenido/enlace/imagen, Flow A/Flow B y regresiones de publicación.
- Documentación normativa: especificaciones OpenSpec y artefactos editoriales; el cambio debe señalar explícitamente qué reglas cerradas de BL-021/US-051 quedan supersedidas por esta decisión.

## Related Product Context

Este cambio retoma la intención de BL-021 / US-051–US-052 (ritmo editorial y calendario que no prometa horarios imposibles) y se alinea con BL-016–BL-019 / US-074–US-082 (Flow B con una única aprobación humana de blog y reutilización del camino Flow A). Los criterios de control, idempotencia, publicación fallida y habilitación de LinkedIn permanecen fuera de la simplificación y no se consideran satisfechos solo por implementar el nuevo cálculo.

