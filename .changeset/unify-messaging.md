---
'@pikku/addon-whatsapp': patch
'@pikku/addon-whatsapp-baileys': patch
---

Use `WhatsAppMessagingAdapter` for WhatsApp Cloud webhooks and `BaileysMessagingAdapter` for linked devices. Both adapters implement `MessagingAdapter` from `@pikku/core/messaging`. Register them with `wireMessaging` and use the matching `platform` key, `whatsapp` or `baileys`, for Studio setup. Upgrade core and the CLI to the messaging release before rebuilding.
