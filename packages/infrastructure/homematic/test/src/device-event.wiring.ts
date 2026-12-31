import { wireTrigger, wireTriggerSource } from '#pikku/trigger'
import { deviceEvent } from '@pikku/addon-homematic'
import { onDeviceEvent } from './on-device-event.function.js'

wireTrigger({
  name: 'homematic-event',
  description: 'When the plug or its button reports something',
  func: onDeviceEvent,
})

wireTriggerSource({
  name: 'homematic-event',
  func: deviceEvent,
  input: { addresses: ['PLUG1'], keys: ['STATE'] },
})
