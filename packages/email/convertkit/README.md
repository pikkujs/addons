# @pikku/addon-convertkit

Consume the ConvertKit API.

## Use it

```bash
bun add @pikku/addon-convertkit
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'convertkit', package: '@pikku/addon-convertkit' })
```

## Variables

- `CONVERTKIT_BASE_URL` — The base URL for the ConvertKit API.

## Credentials

Each user connects their own.

- `convertkit` — Consume the ConvertKit API.

## Shared credentials

Connected once for the whole app.

- `convertkitWebhookSecret` — A token of your choosing, added to the webhook URL as ?token=.

## Functions

- `convertkitWebhookReceive` — Read a Kit webhook into trigger events.
- `customFieldCreate` — CustomFieldCreate.
- `customFieldDelete` — CustomFieldDelete.
- `customFieldGetAll` — CustomFieldGetAll.
- `customFieldGet` — CustomFieldGet.
- `customFieldUpdate` — CustomFieldUpdate.
- `formAddSubscriber` — FormAddSubscriber.
- `formGetAll` — FormGetAll.
- `formGetSubscriptions` — FormGetSubscriptions.
- `sequenceAddSubscriber` — SequenceAddSubscriber.
- `sequenceGetAll` — SequenceGetAll.
- `sequenceGetSubscriptions` — SequenceGetSubscriptions.
- `tagCreate` — TagCreate.
- `tagGetAll` — TagGetAll.
- `tagSubscriberAdd` — TagSubscriberAdd.
- `tagSubscriberDelete` — TagSubscriberDelete.
- `tagSubscriberGetAll` — TagSubscriberGetAll.
