# @pikku/addon-mqtt

Publish messages to an MQTT broker.

## Use it

```bash
bun add @pikku/addon-mqtt
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'mqtt', package: '@pikku/addon-mqtt' })
```

## Variables

- `MQTT_BASE_URL` — The base URL for the MQTT API.

## Credentials

Each user connects their own.

- `mqtt` — Publish messages to an MQTT broker.

## Functions

- `sendMessage` — Publish a message to an MQTT topic.
