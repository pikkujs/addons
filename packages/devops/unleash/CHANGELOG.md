# @pikku/addon-unleash

## 0.1.0

### Minor Changes

- 4f33dc7: Read feature flags from PostHog and Unleash. Each is a read-only `FeatureFlagSource` built on core's `CachedFlagSource`, so the operator surface stays in PostHog or Unleash and nothing is written back. The new `@pikku/addon-unleash` is the Unleash source; `@pikku/addon-posthog` gains a PostHog source. PostHog, Google Analytics 4, Meta Conversions and Segment also ship an analytics sink for core's `@pikku/core/analytics`, with unit tests.
