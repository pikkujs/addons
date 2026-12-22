import { definePlugin } from '#pikku/addon/screens'

export default definePlugin({
  title: 'whatsapp__title',
  screens: [],
  messaging: {
    whatsapp: {
      title: 'whatsapp_messaging__title',
      setup: [
        { kind: 'keys', secret: 'WHATSAPP_CREDENTIALS', text: 'whatsapp_keys' },
        {
          kind: 'address',
          text: 'whatsapp_address',
          values: { field: 'Callback URL', verifyField: 'Verify token' },
        },
        { kind: 'check', expect: 'verified', text: 'whatsapp_verified' },
        { kind: 'check', expect: 'message', text: 'whatsapp_message' },
      ],
    },
  },
})
