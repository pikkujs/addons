---
"@pikku/addon-whatsapp": minor
"@pikku/addon-whatsapp-baileys": minor
---

Declare how Studio connects each WhatsApp gateway, with `definePlugin` `gateways` (`src/screens.ts`) and an English catalog in `messages/en.json`. `whatsapp` asks for `WHATSAPP_CREDENTIALS`, shows the Callback URL and verify token, and waits for Meta's verification and a first message. `baileys` shows a QR code to scan and waits for a first message. A `wireGateway` must use `platform: 'whatsapp'` or `platform: 'baileys'` to pick these up, and the app wires the addon with `ui: true`. Needs a `@pikku/cli` that reads `gateways`.
