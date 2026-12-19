---
"@pikku/addon-unleash": minor
"@pikku/addon-posthog": patch
"@pikku/addon-google-analytics": patch
"@pikku/addon-meta-conversions": patch
"@pikku/addon-segment": patch
---

Read feature flags from PostHog and Unleash. Each is a read-only `FeatureFlagSource` built on core's `CachedFlagSource`, so the operator surface stays in PostHog or Unleash and nothing is written back. The new `@pikku/addon-unleash` is the Unleash source; `@pikku/addon-posthog` gains a PostHog source. PostHog, Google Analytics 4, Meta Conversions and Segment also ship an analytics sink for core's `@pikku/core/analytics`, with unit tests.
