# @pikku/addon-dhl

DHL addon.

## Use it

```bash
bun add @pikku/addon-dhl
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'dhl', package: '@pikku/addon-dhl' })
```

## Variables

- `DHL_BASE_URL` — The base URL for the DHL API.

## Credentials

Each user connects their own.

- `dhl` — DHL addon.

## Functions

- `shipmentGet` — Get tracking details for a shipment.
