import '../.pikku/pikku-bootstrap.gen.js'

import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { rpcService } from '@pikku/core/rpc'
import { ConsoleLogger } from '@pikku/core/services'
import { InMemoryTriggerService } from '@pikku/core/services/in-memory-trigger'
import { stopSingletonServices } from '@pikku/core/utils'
import { ZigbeeService, type ZigbeeEvent } from '../../src/zigbee.service.js'
import { pressed } from './on-button.function.js'
import { paired } from './on-pairing.function.js'
import { createPlatformServices } from './platform.js'
import { bulb, button, PretendRadio, until, wallSwitch } from './pretend-radio.js'
import { createSingletonServices } from './services.js'

const radio = new PretendRadio()
const triggers = new InMemoryTriggerService()
const [light, remote, wall] = [bulb(), button(), wallSwitch()]
let folder: string
let rpc: { invoke(name: string, data: unknown): Promise<any> }
const config = () => ({ port: `tcp://127.0.0.1:${radio.port}`, adapter: 'zstack' as const, folder, channel: 20 })
const valueOf = async (address: string, key: string, refresh = false) =>
  (await rpc.invoke('zigbee:getDevice', { address, refresh })).values.find((v: any) => v.key === key)
const ready = (address: string) => until(() => paired.some((p) => p.address === address && p.status === 'ready'))

before(async () => {
  folder = await mkdtemp(join(tmpdir(), 'zigbee-'))
  await radio.start()
  const platform = await createPlatformServices({ ZIGBEE: JSON.stringify(config()) }, {}, { requiredServices: [] })
  rpc = rpcService.getContextRPCService((await createSingletonServices({}, platform)) as any, {}) as any
  await triggers.start()
})
after(async () => {
  await triggers.stop()
  await stopSingletonServices()
  await radio.stop()
  await rm(folder, { recursive: true })
})

test('a new network has a key of its own, which only this user can read', async () => {
  assert.deepEqual(await rpc.invoke('zigbee:listDevices', {}), { devices: [] })
  const network = JSON.parse(await readFile(join(folder, 'network.json'), 'utf8'))
  assert.equal(network.networkKey.length, 16)
  assert.deepEqual(network.channelList, [20])
  assert.equal((await stat(join(folder, 'network.json'))).mode & 0o777, 0o600)
  assert.deepEqual(radio.memory.get(98), Buffer.from(network.networkKey))
})

test('devices pair while the network is open, and say what they are', async () => {
  await rpc.invoke('zigbee:allowPairing', { seconds: 60 })
  assert.equal(radio.open, true)
  radio.join(light)
  await ready(light.address)
  assert.deepEqual(paired[0], { address: light.address, status: 'found' })
  assert.equal(paired[1]!.model, 'LED1623G12')
  radio.join(remote)
  radio.join(wall)
  await Promise.all([ready(remote.address), ready(wall.address)])
  await rpc.invoke('zigbee:allowPairing', { seconds: 0 })
  assert.equal(radio.open, false)
  const { devices } = await rpc.invoke('zigbee:listDevices', {})
  assert.deepEqual(devices.map((d: any) => [d.model, d.known, d.ready, d.battery]), [
    ['LED1623G12', true, true, false], ['E1743', true, true, true], ['QBKG03LM', true, true, false],
  ])
  assert.ok(remote.reports.includes(1), 'the button was told to report its battery')
})

test('a light is switched and dimmed', async () => {
  assert.equal((await valueOf(light.address, 'state')).value, 'OFF', 'it was asked when it paired')
  await rpc.invoke('zigbee:setValue', { address: light.address, key: 'state', value: true })
  assert.deepEqual([light.got.at(-1)!.cluster, light.got.at(-1)!.command], [6, 1])
  await rpc.invoke('zigbee:setValue', { address: light.address, key: 'brightness', value: 200, transition: 2 })
  assert.deepEqual([...light.got.at(-1)!.data.subarray(0, 3)], [200, 20, 0])
  const { value, min, max, writable } = await valueOf(light.address, 'brightness')
  assert.deepEqual({ value, min, max, writable }, { value: 200, min: 0, max: 254, writable: true })
})

test('refresh asks the device, and a change made at the device is heard', async () => {
  light.attributes['6/0']!.value = Buffer.of(0)
  assert.equal((await valueOf(light.address, 'state')).value, 'ON')
  assert.equal((await valueOf(light.address, 'state', true)).value, 'OFF')
  light.attributes['6/0']!.value = Buffer.of(1)
  radio.attribute(light, 6, 0)
  await until(async () => (await valueOf(light.address, 'state')).value === 'ON')
})

test('each half of a double switch is a value of its own', async () => {
  await rpc.invoke('zigbee:setValue', { address: wall.address, key: 'state_right', value: 'ON' })
  assert.deepEqual([wall.got.at(-1)!.endpoint, wall.got.at(-1)!.command], [3, 1])
  assert.equal((await valueOf(wall.address, 'state_right')).value, 'ON')
})

test('a button press runs what is wired to it, and is not remembered', async () => {
  await rpc.invoke('zigbee:renameDevice', { address: remote.address, name: 'Hall button' })
  radio.command(remote, 6, 1)
  await until(() => pressed.length)
  assert.deepEqual(pressed, [{ address: remote.address, name: 'Hall button', key: 'action', value: 'on' }])
  assert.equal((await valueOf(remote.address, 'action')).value, undefined)
})

test('what cannot be is refused before it is sent', async () => {
  const before = light.got.length
  for (const [address, key, value, says] of [
    [light.address, 'brightness', 300, /from 0 to 254/],
    [light.address, 'brightness', 'bright', /from 0 to 254/],
    [light.address, 'state', 'BLUE', /ON or OFF/],
    [light.address, 'effect', 'dance', /one of blink/],
    [light.address, 'temperature', 20, /has no temperature. It has state, brightness/],
    [remote.address, 'battery', 20, /can only be read/],
    ['0x0000000000000009', 'state', 'ON', /no Zigbee device/],
  ] as const) await assert.rejects(rpc.invoke('zigbee:setValue', { address, key, value }), says)
  assert.equal(light.got.length, before)
})

test('one that is out of reach says so', async () => {
  radio.devices = radio.devices.filter((d) => d !== wall)
  await assert.rejects(rpc.invoke('zigbee:setValue', { address: wall.address, key: 'state_left', value: 'ON' }), /asleep, without power or out of reach/)
  radio.devices.push(wall)
})

test('it finds the radio again when that was unplugged', async () => {
  const other = new PretendRadio()
  await other.start()
  const own = await mkdtemp(join(tmpdir(), 'zigbee-'))
  const service = new ZigbeeService({ ...config(), port: `tcp://127.0.0.1:${other.port}`, folder: own }, new ConsoleLogger(), 50)
  // One network at a time: the library keeps its devices in one place.
  await stopFirst()
  try {
    const events: ZigbeeEvent[] = []
    await service.onEvent((e) => events.push(e))
    await service.allowPairing(60)
    const lamp = bulb()
    other.join(lamp)
    await until(async () => (await service.listDevices())[0]?.ready)
    await service.renameDevice(lamp.address, 'Desk')
    const { port } = other
    await other.stop()
    await new Promise((r) => setTimeout(r, 150))
    await assert.rejects(service.listDevices(), /cannot be used/)
    await other.start(port)
    await until(async () => (await service.listDevices().catch(() => []))[0]?.name === 'Desk')
    other.calls = []
    events.length = 0
    other.attribute(lamp, 8, 0)
    await until(() => events.some((e) => e.key === 'brightness' && e.name === 'Desk'))

    await service.stop()
    const again = new ZigbeeService({ ...config(), port: `tcp://127.0.0.1:${port}`, folder: own }, new ConsoleLogger(), 50)
    assert.equal((await again.listDevices())[0]!.name, 'Desk')
    assert.equal((await again.getDevice(lamp.address)).values.find((v) => v.key === 'brightness')!.value, 100, 'what it last said is remembered')
    assert.ok(!other.calls.includes('bdbStartCommissioning'), 'the network is the same one')
    await again.removeDevice(lamp.address)
    assert.deepEqual(await again.listDevices(), [])
    assert.deepEqual(other.devices, [], 'it was told to leave')
    await again.stop()
  } finally {
    await service.stop()
    await other.stop()
    await rm(own, { recursive: true })
  }
})

const stopFirst = async () => {
  await triggers.stop()
  await stopSingletonServices()
}
