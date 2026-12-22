# Design

## Goals / Non-Goals

**Goals:** reemplazar el icono de canal por `Check` cuando el estado sea `completed`, conservando el badge de progreso para `in_progress`.

**Non-Goals:** no cambiar la semántica de publicación, los datos ni el color de estados pendientes.

## Decision

`ChannelStatusCell` seleccionará `Check` para cualquier canal con `value === "completed"`; LinkedIn seguirá mostrando su logo y el badge `publicadas/total` mientras esté en progreso.
