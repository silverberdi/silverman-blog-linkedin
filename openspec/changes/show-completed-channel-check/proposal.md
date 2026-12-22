# Proposal

## Why

Los canales verdes muestran todavía el logo del canal, por lo que no hay una confirmación visual inequívoca de que todas las publicaciones terminaron.

## What Changes

- Mostrar un check en cualquier canal completado y verde.
- Mantener el logo del canal para estados pendientes o en progreso.
- No alterar los conteos ni los estados persistidos.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `linkedin-variant-supervision-console`: confirmación visual explícita del estado completado.

## Impact

- Solo afecta el render de la celda de estados del grid de Artículos.
