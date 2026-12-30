# @pikku/addon-elevenlabs

ElevenLabs speech-to-text and text-to-speech.

## Use it

```bash
bun add @pikku/addon-elevenlabs
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'elevenlabs', package: '@pikku/addon-elevenlabs' })
```

## Secrets

- `ELEVENLABS_API_KEY` — ElevenLabs API key for speech-to-text and text-to-speech.

## Credentials

Connected once for the whole app.

- `elevenlabsWebhookSecret` — The webhook's HMAC secret.

## Functions

- `elevenlabsWebhookReceive` — Read a ElevenLabs webhook into trigger events.
- `synthesize` — Synthesizes text to speech using ElevenLabs text-to-speech.
- `transcribe` — Transcribes audio to text using ElevenLabs speech-to-text.
