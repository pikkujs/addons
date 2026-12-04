---
"@pikku/addon-stripe": patch
---

Rebuild against current pikku. The published build imported core scenario paths that no longer exist, so consumers on current `@pikku/core` failed to type-check. Requires `@pikku/core@^0.12.166`.
