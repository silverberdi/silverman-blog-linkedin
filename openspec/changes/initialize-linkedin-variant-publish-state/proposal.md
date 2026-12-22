# Proposal

## Why

La generación de un paquete LinkedIn crea los artefactos, pero algunas campañas quedan con `publish_state` nulo. Eso hace que la programación posterior rechace un paquete válido antes de poder inicializar sus variantes.

## What Changes

- Marcar cada variante generada o recuperada correctamente como `pending`.
- Hacer que las comprobaciones de idempotencia normalicen paquetes existentes sin estado a `pending` cuando sus artefactos y hashes sean válidos.
- Reparar una campaña ya generada que quedó con estados nulos.
- Añadir pruebas de generación, idempotencia y programación posterior.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `linkedin-derivative-package-generation`: un paquete exitoso deja sus variantes listas para programación.
- `linkedin-distribution-scheduling-model`: las variantes listas se reconocen como `pending` y pueden programarse.

## Impact

- Afecta `linkedin_package_flow.py`, la validación de programación editorial y sus pruebas.
- No cambia n8n ni publica inmediatamente en LinkedIn.
- La reparación de datos se limita a la campaña afectada y conserva sus artefactos existentes.
