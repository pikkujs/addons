import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { WhatsAppMessagingAdapter } from './whatsapp-messaging-adapter.js'
import type { WhatsappService } from './whatsapp-api.service.js'

// Mock WhatsApp service
const createMockWhatsappService = () => {
  const sentMessages: Array<{ endpoint: string; body: unknown }> = []
  return {
    service: {
      phoneNumberId: 'test-phone-id',
      request: async (
        method: string,
        endpoint: string,
        options?: { body?: unknown }
      ) => {
        sentMessages.push({ endpoint, body: options?.body })
        return { messages: [{ id: 'msg-id-1' }] }
      },
    } as unknown as WhatsappService,
    sentMessages,
  }
}

describe('WhatsAppMessagingAdapter', () => {
  describe('parse', () => {
    test('parses a text message from WhatsApp webhook', () => {
      const { service } = createMockWhatsappService()
      const adapter = new WhatsAppMessagingAdapter(
        service,
        'verify-token',
        'app-secret'
      )

      const result = adapter.parse({
        object: 'whatsapp_business_account',
        entry: [
          {
            id: 'biz-account-1',
            changes: [
              {
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '+1234567890',
                    phone_number_id: 'phone-1',
                  },
                  contacts: [
                    { profile: { name: 'John' }, wa_id: '491234567890' },
                  ],
                  messages: [
                    {
                      from: '491234567890',
                      id: 'wamid.abc123',
                      timestamp: '1234567890',
                      text: { body: 'Hello from WhatsApp!' },
                      type: 'text',
                    },
                  ],
                },
                field: 'messages',
              },
            ],
          },
        ],
      })

      assert.ok(result)
      assert.equal(result.senderId, '491234567890')
      assert.equal(result.text, 'Hello from WhatsApp!')
      assert.equal(result.metadata?.messageId, 'wamid.abc123')
      assert.equal(result.metadata?.contactName, 'John')
    })

    test('returns null for status updates (non-message events)', () => {
      const { service } = createMockWhatsappService()
      const adapter = new WhatsAppMessagingAdapter(
        service,
        'verify-token',
        'app-secret'
      )

      const result = adapter.parse({
        object: 'whatsapp_business_account',
        entry: [
          {
            changes: [
              {
                value: {
                  statuses: [
                    {
                      id: 'wamid.abc',
                      status: 'delivered',
                    },
                  ],
                },
                field: 'messages',
              },
            ],
          },
        ],
      })

      assert.equal(result, null)
    })

    test('returns null for non-whatsapp payloads', () => {
      const { service } = createMockWhatsappService()
      const adapter = new WhatsAppMessagingAdapter(
        service,
        'verify-token',
        'app-secret'
      )

      assert.equal(adapter.parse({ object: 'other' }), null)
      assert.equal(adapter.parse(null), null)
      assert.equal(adapter.parse(undefined), null)
    })

    test('parses interactive button reply', () => {
      const { service } = createMockWhatsappService()
      const adapter = new WhatsAppMessagingAdapter(
        service,
        'verify-token',
        'app-secret'
      )

      const result = adapter.parse({
        object: 'whatsapp_business_account',
        entry: [
          {
            changes: [
              {
                value: {
                  messages: [
                    {
                      from: '491234567890',
                      id: 'wamid.xyz',
                      type: 'interactive',
                      interactive: {
                        type: 'button_reply',
                        button_reply: {
                          id: 'btn-1',
                          title: 'Yes',
                        },
                      },
                    },
                  ],
                },
                field: 'messages',
              },
            ],
          },
        ],
      })

      assert.ok(result)
      assert.equal(result.text, 'Yes')
    })
  })

  describe('send', () => {
    test('sends a text message', async () => {
      const { service, sentMessages } = createMockWhatsappService()
      const adapter = new WhatsAppMessagingAdapter(
        service,
        'verify-token',
        'app-secret'
      )

      await adapter.send('491234567890', { text: 'Hello back!' })

      assert.equal(sentMessages.length, 1)
      const body = sentMessages[0].body as Record<string, any>
      assert.equal(body.messaging_product, 'whatsapp')
      assert.equal(body.to, '491234567890')
      assert.equal(body.type, 'text')
      assert.equal(body.text.body, 'Hello back!')
    })

    test('sends rich content', async () => {
      const { service, sentMessages } = createMockWhatsappService()
      const adapter = new WhatsAppMessagingAdapter(
        service,
        'verify-token',
        'app-secret'
      )

      await adapter.send('491234567890', {
        richContent: {
          type: 'template',
          template: { name: 'hello_world', language: { code: 'en_US' } },
        },
      })

      assert.equal(sentMessages.length, 1)
      const body = sentMessages[0].body as Record<string, any>
      assert.equal(body.to, '491234567890')
      assert.equal(body.type, 'template')
    })
  })

  describe('verifyWebhook', () => {
    test('verifies with correct token', async () => {
      const { service } = createMockWhatsappService()
      const adapter = new WhatsAppMessagingAdapter(
        service,
        'my-verify-token',
        'app-secret'
      )

      const result = await adapter.verifyWebhook({
        'hub.mode': 'subscribe',
        'hub.verify_token': 'my-verify-token',
        'hub.challenge': 'challenge-value-123',
      })

      assert.deepEqual(result, {
        verified: true,
        response: 'challenge-value-123',
      })
    })

    test('rejects with wrong token', async () => {
      const { service } = createMockWhatsappService()
      const adapter = new WhatsAppMessagingAdapter(
        service,
        'my-verify-token',
        'app-secret'
      )

      const result = await adapter.verifyWebhook({
        'hub.mode': 'subscribe',
        'hub.verify_token': 'wrong-token',
        'hub.challenge': 'challenge-value',
      })

      assert.deepEqual(result, { verified: false })
    })

    test('verifies with dot-nested query shape (pikku query())', async () => {
      const { service } = createMockWhatsappService()
      const adapter = new WhatsAppMessagingAdapter(
        service,
        'my-verify-token',
        'app-secret'
      )

      const result = await adapter.verifyWebhook({
        hub: {
          mode: 'subscribe',
          verify_token: 'my-verify-token',
          challenge: 'challenge-value-123',
        },
      })

      assert.deepEqual(result, {
        verified: true,
        response: 'challenge-value-123',
      })
    })

    test('rejects a non-subscribe request carrying no signature', async () => {
      const { service } = createMockWhatsappService()
      const adapter = new WhatsAppMessagingAdapter(
        service,
        'my-verify-token',
        'app-secret'
      )

      await assert.rejects(
        () =>
          adapter.verifyWebhook({
            'hub.mode': 'unsubscribe',
            'hub.verify_token': 'my-verify-token',
            'hub.challenge': 'challenge-value',
          }),
        /signature/i
      )
    })
  })
})

test('ignores a Cloud API message without a sender or message ID', () => {
  const { service } = createMockWhatsappService()
  const adapter = new WhatsAppMessagingAdapter(service, 'token', 'secret')
  const parse = (message: unknown) =>
    adapter.parse({
      object: 'whatsapp_business_account',
      entry: [
        { changes: [{ field: 'messages', value: { messages: [message] } }] },
      ],
    })
  assert.equal(parse({ type: 'text', from: '123' }), null)
  assert.equal(parse({ type: 'text', id: 'm1' }), null)
  const incoming = parse({
    type: 'text',
    id: 'm2',
    from: '123',
    timestamp: 123,
  })
  assert.ok(incoming)
  const id: string = incoming.metadata.messageId
  assert.equal(id, 'm2')
  assert.equal(incoming.metadata.timestamp, undefined)
})
