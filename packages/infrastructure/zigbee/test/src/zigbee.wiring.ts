import { wireTrigger, wireTriggerSource } from '#pikku/trigger'
import { deviceEvent, devicePairing } from '@pikku/addon-zigbee'
import { onButton } from './on-button.function.js'
import { onPairing } from './on-pairing.function.js'

wireTrigger({ name: 'button', description: 'When a button is pressed', func: onButton })
wireTriggerSource({ name: 'button', func: deviceEvent, input: { keys: ['action'] } })

wireTrigger({ name: 'pairing', description: 'When a device joins or leaves', func: onPairing })
wireTriggerSource({ name: 'pairing', func: devicePairing, input: {} })
