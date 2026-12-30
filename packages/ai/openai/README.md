# @pikku/addon-openai

OpenAI API for chat, images, moderation, and embeddings.

## Use it for the app's embeddings

The app's `aiEmbedding` uses OpenAI, with no code:

```bash
pikku dev --platform-services @pikku/addon-openai/platform-services
pikku deploy plan --platformServices @pikku/addon-openai/platform-services
```

| Variable | What it is |
| --- | --- |
| `OPENAI_API_KEY` | Your OpenAI API key |
| `OPENAI_EMBEDDING_MODEL` | Defaults to `text-embedding-3-small` |
| `OPENAI_EMBEDDING_DIMENSIONS` | The size of a vector, when it is not the model's own |

Without `OPENAI_API_KEY` the app keeps the service it has.

## Functions

- `chatComplete` — generate chat completions
- `imageCreate` — generate images from prompts
- `textModerate` — moderate text for policy violations
- `textEmbedding` — generate text embeddings

## Secrets

`OPENAI_API_KEY` — OpenAI API key (string)

## Dependencies

- openai
