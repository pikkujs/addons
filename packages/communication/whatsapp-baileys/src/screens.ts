import { definePlugin } from '#pikku/addon/screens'

export default definePlugin({
  title: 'baileys__title',
  screens: [],
  messaging: {
    baileys: {
      title: 'baileys_messaging__title',
      setup: [
        { kind: 'link', text: 'baileys_link' },
        { kind: 'check', expect: 'message', text: 'baileys_message' },
      ],
    },
  },
})
