---
'@pikku/addon-slack': patch
---

Receive Slack messages with `SlackMessagingAdapter` from `@pikku/addon-slack/messaging`. It verifies Slack's signature and replies in the original thread. The same entry point has the slash command and OAuth helpers. This replaces `@pikku/gateway-slack` and needs `@pikku/core` 0.12.174 or later.
