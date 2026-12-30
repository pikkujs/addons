/**
 * @module @pikku/addon-openai/platform-services
 *
 * A host platform services module: name it with
 * `--platform-services @pikku/addon-openai/platform-services` and the app's
 * `aiEmbedding` uses OpenAI. Without `OPENAI_API_KEY` in the environment it
 * returns nothing, so the same build keeps the service it has.
 */
import { pikkuPlatformServices } from '@pikku/core/lifecycle'
import type { CoreSingletonServices } from '@pikku/core/types'
import OpenAI from 'openai'
import { OpenAIEmbeddingService } from './embedding-service.js'

export const createPlatformServices = pikkuPlatformServices<CoreSingletonServices>(async (env) => {
  if (!env.OPENAI_API_KEY) return {}
  const dimensions = env.OPENAI_EMBEDDING_DIMENSIONS
    ? Number(env.OPENAI_EMBEDDING_DIMENSIONS)
    : undefined
  if (dimensions !== undefined && !(Number.isInteger(dimensions) && dimensions > 0)) {
    throw new Error('OPENAI_EMBEDDING_DIMENSIONS must be a whole number')
  }
  const aiEmbedding = new OpenAIEmbeddingService(
    new OpenAI({ apiKey: env.OPENAI_API_KEY }),
    { model: env.OPENAI_EMBEDDING_MODEL || undefined, dimensions }
  )
  return { aiEmbedding }
})
