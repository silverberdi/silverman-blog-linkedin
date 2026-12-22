# Proposal

## Why

El badge de progreso LinkedIn se posiciona dentro del botón del canal y queda recortado por el contenedor de la celda AG Grid.

## What Changes

- Renderizar el badge fuera del botón, en un wrapper visible.
- Aumentar su tamaño y contraste para que el conteo sea legible.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `linkedin-variant-supervision-console`: el progreso parcial debe ser visible en la tabla.

## Impact

- Solo afecta el render de la celda de estados de Artículos.
