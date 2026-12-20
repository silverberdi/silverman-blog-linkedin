# Evidencia visual para cambios UI de OpenSpec

Todo cambio OpenSpec que modifique una superficie de la consola debe incluir
evidencia visual antes de marcar su tarea como completada.

## Mínimo requerido

1. Ejecutar la suite focalizada de la superficie y el build de producción.
2. Revisar la superficie en escritorio y en un viewport móvil (390 px de ancho).
3. Registrar en el PR la ruta o work area, los viewports revisados y cualquier
   bloqueo que dependa del despliegue.
4. Comprobar que no existe overflow horizontal, texto recortado, acción sin
   destino, estado seleccionado ilegible ni una región vacía inexplicada en el
   primer viewport.

Cuando el backend o el despliegue no estén disponibles, se puede usar el
fixture local de visual QA (`VITE_VISUAL_QA=true`) y documentar la limitación.
La tarea no debe quedar bloqueada por esa dependencia: se difiere la validación
real y se conserva la evidencia local.

## Formato recomendado para el PR

```text
Visual QA: Inicio, Artículos
Viewports: 1440x900, 390x844
Checks: sin overflow; acciones navegables; estados vacío/cargado revisados
Bloqueos diferidos: ninguno (o indicar el despliegue pendiente)
```
