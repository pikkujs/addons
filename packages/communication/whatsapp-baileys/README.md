# @pikku/addon-whatsapp-baileys

WhatsApp messaging via the unofficial [Baileys](https://github.com/WhiskeySockets/Baileys) Web client. Authenticate by scanning a QR code with your personal WhatsApp — no Business account needed.

> **Unofficial.** Baileys reverse-engineers the WhatsApp Web protocol. It is not sanctioned by Meta, and using it may result in your WhatsApp account being banned. For the official Business Cloud API, use [`@pikku/addon-whatsapp`](../whatsapp).

## Installation

```bash
npm install @pikku/addon-whatsapp-baileys @whiskeysockets/baileys qrcode-terminal
```

## Receive messages from a linked device

Register the listener in your app's wiring module. The adapter opens its socket when Pikku starts the listener.

```typescript
import { BaileysMessagingAdapter } from '@pikku/addon-whatsapp-baileys'
import { wireMessaging } from '#pikku/messaging'
import { handler } from './whatsapp.function.js'

wireMessaging({
  name: 'baileys',
  platform: 'baileys',
  type: 'listener',
  adapter: new BaileysMessagingAdapter({ auth: '.baileys-auth' }),
  func: handler,
})
```

If you manage the server lifecycle yourself, start the listener service after Pikku initializes the application and stop it during shutdown.

```typescript
import { LocalMessagingService } from '@pikku/core/services/local-messaging'

const listeners = new LocalMessagingService()
await listeners.start()
// During shutdown
await listeners.stop()
```

The adapter prints the pairing code to the terminal by default. Pass an `onQR` callback in the adapter options to display it elsewhere. Keep the authentication directory private and persist it between restarts.

## Handler types

Use `InboundMessage` and `OutboundMessage` from `@pikku/core/messaging` for a shared text handler. For provider-specific behavior, import `BaileysInboundMessage` and `BaileysOutboundMessage` from this package. The message ID, group participant and push name are optional. Rich replies use `AnyMessageContent` from the installed Baileys client.

## Dependencies

- `@whiskeysockets/baileys` — peer dependency
- `qrcode-terminal` — peer dependency (default QR rendering)
