# Proposal

## Why

La consola puede confundir un paquete LinkedIn generado con publicaciones ya realizadas. El operador necesita distinguir pendiente, envío parcial y las tres publicaciones completamente confirmadas.

## What Changes

- Calcular el estado LinkedIn a partir del número real de variantes publicadas.
- Mostrar un estado intermedio con badge `enviadas/total` cuando hay publicaciones parciales.
- Mantener blanco el estado de un paquete listo pero aún no publicado y reservar verde para el total confirmado.
- Exponer el conteo de publicaciones en la proyección del worker y en el modelo de la consola.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `linkedin-variant-supervision-console`: estado visual honesto para publicación parcial y paquete generado.

## Impact

- Afecta la proyección de campañas del worker, los tipos de la consola y la celda de estado de Artículos.
- No cambia la publicación, programación ni el contenido de LinkedIn.
