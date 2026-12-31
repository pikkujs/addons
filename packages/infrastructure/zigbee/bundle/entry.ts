import converters from './converters.gen.cjs'
import { Controller, setLogger } from 'zigbee-herdsman'
import { Device, Endpoint, Group } from 'zigbee-herdsman/dist/controller/model'

// The library tells these apart by the name of their class, which a bundler is free to change.
for (const [name, model] of Object.entries({ Device, Endpoint, Group })) Object.defineProperty(model, 'name', { value: name })

export { Controller, converters, setLogger }
