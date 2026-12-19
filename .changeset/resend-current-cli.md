---
'@pikku/addon-resend': patch
---

Rebuild against @pikku/cli 0.12.225 and @pikku/core 0.12.171, so the published generated files no longer import the removed `@pikku/core/scenario`. The build now deletes `.pikku` and `dist` before generating, so files an older CLI left behind are not shipped.
