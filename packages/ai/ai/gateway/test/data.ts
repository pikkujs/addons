import type { ModelRoute } from '@pikku/addon-ai'
export const route: ModelRoute = {
  id: 'demo',
  mode: 'metered',
  enabled: true,
  provider: 'fixture.chat',
  upstreamModel: 'sample',
  credentialRef: 'primary',
  payer: 'byok',
  capabilities: ['chat', 'responses', 'stream', 'tools', 'json_schema'],
  cache: 'read',
  maxInputTokens: 1000,
  maxOutputTokens: 64,
  timeoutMs: 10000,
}
export const usage = {
  prompt_tokens: 100,
  completion_tokens: 12,
  total_tokens: 112,
  prompt_tokens_details: { cached_tokens: 60 },
  completion_tokens_details: { reasoning_tokens: 4 },
}
export const chat = {
  model: 'demo',
  messages: [{ role: 'user', content: 'city?' }],
}
export const completion = () => ({
  object: 'chat.completion',
  id: 'chatcmpl-' + crypto.randomUUID(),
  created: 1,
  model: 'sample',
  choices: [
    {
      index: 0,
      message: { role: 'assistant', content: 'hello' },
      finish_reason: 'stop',
    },
  ],
  usage,
})
