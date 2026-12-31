import '../.pikku/pikku-bootstrap.gen.js'

import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { rpcService } from '@pikku/core/rpc'
import { ConsoleLogger } from '@pikku/core/services'
import { InMemoryTriggerService } from '@pikku/core/services/in-memory-trigger'
import { stopSingletonServices } from '@pikku/core/utils'
import { HomematicService, type HomematicEvent } from '../../src/homematic.service.js'
import { deviceEvents } from './on-device-event.function.js'
import { createPlatformServices } from './platform.js'
import { PretendCcu, until } from './pretend-ccu.js'
import { createSingletonServices } from './services.js'

const ccu = new PretendCcu()
const triggers = new InMemoryTriggerService()
let rpc: { invoke(name: string, data: unknown): Promise<any> }
const config = () => ({ host: '127.0.0.1', interfaces: ['HmIP-RF' as const], callbackPort: 0, tls: false, ports: { 'HmIP-RF': ccu.port, web: ccu.port } })

before(async () => {
  await ccu.start()
  const platform = await createPlatformServices(
    { HOMEMATIC: JSON.stringify(config()), HOMEMATIC_LOGIN: JSON.stringify({ username: 'appi', password: 'secret' }) },
    {},
    { requiredServices: [] }
  )
  rpc = rpcService.getContextRPCService((await createSingletonServices({}, platform)) as any, {}) as any
  await triggers.start()
})
after(async () => {
  await triggers.stop()
  assert.equal(ccu.subscriber, undefined, 'it signs off when it stops')
  await stopSingletonServices()
  await ccu.stop()
})

test('devices come with the names and rooms of the CCU, and the session is given back', async () => {
  const { devices } = await rpc.invoke('homematic:listDevices', {})
  assert.deepEqual(devices[0], {
    address: 'PLUG1', type: 'HmIP-PS', name: 'Coffee machine', rooms: ['Küche', 'Living room'], interface: 'HmIP-RF', firmware: '2.6.2',
    channels: [{ address: 'PLUG1:3', type: 'SWITCH_VIRTUAL_RECEIVER', name: 'Coffee machine:3', rooms: ['Küche', 'Living room'] }],
  })
  assert.equal(devices.length, 2)
  assert.equal(ccu.sessions, 0)
})

test('a channel says what it reports and what can be set', async () => {
  const { values } = await rpc.invoke('homematic:getChannel', { address: 'HEAT1:1' })
  assert.deepEqual(values[0], { key: 'SET_POINT_TEMPERATURE', type: 'FLOAT', writable: true, min: 4.5, max: 30.5, unit: '°C', options: undefined, value: 21.5 })
  assert.equal(values.find((v: any) => v.key === 'PRESS_SHORT').value, undefined)
})

test('a device that has settings only reads as empty', async () => {
  assert.deepEqual(await rpc.invoke('homematic:getChannel', { address: 'PLUG1' }), { values: [] })
  assert.ok(!ccu.calls.some((c) => c.params[0] === 'PLUG1'))
})

test('values are sent as the type the CCU wants', async () => {
  const sent = async (address: string, key: string, value: unknown) => {
    await rpc.invoke('homematic:setValue', { address, key, value })
    return ccu.calls.filter((c) => c.method === 'setValue').pop()!.xml
  }
  assert.match(await sent('PLUG1:3', 'STATE', true), /<boolean>1<\/boolean>/)
  assert.match(await sent('HEAT1:1', 'SET_POINT_TEMPERATURE', 21), /<double>21<\/double>/)
  assert.match(await sent('HEAT1:1', 'LEVEL', -0.005), /<double>-0.005<\/double>/)
  assert.match(await sent('HEAT1:1', 'RAMP', 111600), /<double>111600<\/double>/)
  assert.match(await sent('HEAT1:1', 'WINDOW_STATE', 'OPEN'), /<int>1<\/int>/)
})

test('a wrong value never reaches the CCU', async () => {
  const before = ccu.calls.filter((c) => c.method === 'setValue').length
  for (const [address, key, value, why] of [
    ['HEAT1:1', 'SET_POINT_TEMPERATURE', 50, /from 4.5 to 30.5/],
    ['HEAT1:1', 'LEVEL', -0.5, /from 0 to 1/],
    ['HEAT1:1', 'WINDOW_STATE', 'AJAR', /one of CLOSED, OPEN/],
    ['PLUG1:3', 'PROCESS', 1, /only be read/],
    ['PLUG1:3', 'NOPE', 1, /no value NOPE/],
    ['GONE:1', 'STATE', true, /no device GONE:1/],
  ] as const) await assert.rejects(rpc.invoke('homematic:setValue', { address, key, value }), why)
  assert.equal(ccu.calls.filter((c) => c.method === 'setValue').length, before)
})

test('an event fires the trigger, and only the ones asked for', async () => {
  await until(() => ccu.subscriber)
  await ccu.event('HEAT1:1', 'WINDOW_STATE', 1)
  await ccu.event('PLUG1:3', 'PROCESS', 0)
  await ccu.event('PLUG1:3', 'STATE', false)
  await until(() => deviceEvents.length)
  assert.deepEqual(deviceEvents, [{ interface: 'HmIP-RF', address: 'PLUG1:3', key: 'STATE', value: false }])
})

test('a delivery from anyone but the CCU is ignored', async () => {
  const before = deviceEvents.length
  await ccu.event('PLUG1:3', 'STATE', true, 'someone-else')
  await new Promise((r) => setTimeout(r, 50))
  assert.equal(deviceEvents.length, before)
})

test('a wrong password is said plainly', async () => {
  const service = new HomematicService(config(), { username: 'appi', password: 'wrong' }, new ConsoleLogger())
  await assert.rejects(service.listDevices(), /did not accept this username/)
})

test('an interface without a radio module has no devices, and does not hide the others', async () => {
  ccu.off = true
  try {
    assert.deepEqual(await new HomematicService(config(), undefined, new ConsoleLogger()).listDevices(), [])
  } finally {
    ccu.off = false
  }
})

test('an interface that cannot be used is said once, not at every check', async () => {
  const said: string[] = []
  const logger = new ConsoleLogger()
  logger.error = (message: unknown) => void said.push(String(message))
  const service = new HomematicService(config(), undefined, logger, 20)
  ccu.off = true
  try {
    const unsubscribe = await service.subscribe(() => {})
    await new Promise((r) => setTimeout(r, 150))
    await unsubscribe()
  } finally {
    ccu.off = false
  }
  assert.equal(said.length, 1)
  assert.match(said[0]!, /HmIP-RF is not running on the CCU/)
})

test('an interface that never confirms a ping is left alone', async () => {
  const groups = new PretendCcu()
  groups.mute = true
  await groups.start()
  const service = new HomematicService({ ...config(), ports: { 'HmIP-RF': groups.port } }, undefined, new ConsoleLogger(), 20)
  const unsubscribe = await service.subscribe(() => {})
  await until(() => groups.calls.filter((c) => c.method === 'ping').length > 8)
  assert.equal(groups.calls.filter((c) => c.method === 'init').length, 1)
  await unsubscribe()
  await groups.stop()
})

test('it signs on again by itself after the CCU was off, restarted, or stopped delivering', async () => {
  const other = new PretendCcu()
  await other.start()
  await other.stop()
  const events: HomematicEvent[] = []
  const service = new HomematicService({ ...config(), ports: { 'HmIP-RF': other.port } }, undefined, new ConsoleLogger(), 50)
  const unsubscribe = await service.subscribe((e) => events.push(e))
  try {
    await other.start()
    await until(() => other.subscriber)
    await other.stop()
    await new Promise((r) => setTimeout(r, 120))
    await other.start()
    await until(() => other.subscriber)
    await until(() => other.calls.filter((c) => c.method === 'ping').length > 5)
    other.mute = true
    const signedOn = () => other.calls.filter((c) => c.method === 'init').length
    const times = signedOn()
    await until(() => signedOn() > times)
    other.mute = false
    await other.event('PLUG1:3', 'STATE', true)
    assert.equal(events[events.length - 1]?.value, true)
    assert.ok(!events.some((e) => e.key === 'PONG'))
  } finally {
    await unsubscribe()
  }
  assert.equal(other.subscriber, undefined)
  await other.stop()
})
