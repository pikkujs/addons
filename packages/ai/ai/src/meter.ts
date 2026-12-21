import type { ModelRequest, ModelRoute } from './catalog.js'
import type { Evidence } from './pricing.js'
import type { AttemptAuthority, AttemptOptions } from './ports.js'

export type InputMeter = (
  input: Readonly<{
    prompt: unknown
    tools?: unknown
    toolChoice?: unknown
    responseFormat?: unknown
  }>,
  route: Readonly<ModelRoute>
) => number | Promise<number>

/** One admission per model step. Supply fresh job identity for each tool turn. */
export function languageModelMeter(
  authority: AttemptAuthority,
  options: (model: ModelRequest) => AttemptOptions = () => ({}),
  measureInput?: InputMeter
) {
  return {
    async authorize(request: ModelRequest) {
      const attempt = await authority.admit(request, options(request))
      return {
        maxOutputTokens: attempt.maxOutputTokens,
        timeoutMs: attempt.price.route.timeoutMs,
        measureInput: measureInput
          ? (input: Parameters<InputMeter>[0]) =>
              measureInput(input, attempt.price.route)
          : undefined,
        beforeDispatch: (verifiedInputBound?: number) =>
          authority.beforeDispatch(attempt, verifiedInputBound),
        async settle(evidence: Evidence) {
          const decision = await authority.commit(attempt, evidence)
          if (
            decision.status === 'unresolved' &&
            attempt.price.route.mode === 'metered' &&
            (evidence.outcome === 'unresolved' ||
              evidence.outcome === 'completed')
          )
            throw new Error('Unresolved metered usage')
          if (decision.status === 'settled') {
            if (
              !Number.isSafeInteger(decision.providerCostMicros) ||
              decision.providerCostMicros < 0
            )
              throw new Error('Invalid cost receipt')
            return { costMicros: decision.providerCostMicros }
          }
          if (evidence.dispatched && decision.status === 'not_dispatched')
            throw new Error('Invalid dispatch receipt')
        },
      }
    },
  }
}
