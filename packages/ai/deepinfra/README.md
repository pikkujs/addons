# @pikku/addon-deepinfra

DeepInfra's transcription and speech models, for Pikku's voice agents or any app
on the Vercel AI SDK.

`@ai-sdk/deepinfra` covers DeepInfra's language, embedding and image models, but
not audio, and its audio API is not shaped like OpenAI's. This package is that
gap, and nothing else.

You do not need to wire the add-on. It has no functions: it gives your agent
runner the models.

```typescript
import { createDeepInfra } from '@pikku/addon-deepinfra/models'
import { VercelAgentRunner } from '@pikku/ai-vercel'

const agentRunner = new VercelAgentRunner({
  deepinfra: createDeepInfra(), // reads DEEPINFRA_API_KEY, or pass { apiKey }
})
```

Then name a model as provider, slash, model id:

```typescript
voiceInput({ model: 'deepinfra/openai/whisper-large-v3-turbo' })
voiceOutput({ model: 'deepinfra/hexgrad/Kokoro-82M' })
```

Only the first slash separates the provider. The `openai/` after it is who
published the model, not who runs it: this is Whisper on DeepInfra, with no
OpenAI account involved.

## Moving from `@pikku/ai-deepinfra`

Import the same names from `@pikku/addon-deepinfra/models`.
