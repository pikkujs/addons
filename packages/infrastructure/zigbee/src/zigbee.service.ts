import { randomBytes, randomInt } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { BadRequestError, NotFoundError, ServiceUnavailableError } from '@pikku/core/errors'
import type { Logger } from '@pikku/core/services'
import type { z } from 'zod'
import { Controller, converters, setLogger } from '../vendor/zigbee.js'
import type { zigbeeSchema } from './zigbee.variable.js'

type Plain = boolean | number | string | null
export type ZigbeeValue = boolean | number | string | Record<string, Plain> | (Plain | Record<string, Plain>)[]
export type ZigbeeEvent = { address: string; name?: string; key: string; value: ZigbeeValue }
export type ZigbeePairing = { address: string; status: 'found' | 'ready' | 'failed' | 'left'; vendor?: string; model?: string; description?: string }
export type ZigbeeDevice = {
  address: string
  name?: string
  vendor?: string
  model?: string
  description?: string
  known: boolean
  ready: boolean
  battery: boolean
  lastSeen?: string
}
export type ZigbeeValueDescription = {
  key: string
  label: string
  description?: string
  type: string
  writable: boolean
  min?: number
  max?: number
  unit?: string
  options?: (boolean | number | string)[]
  fields?: string[]
}

type Device = ReturnType<Controller['getDevices']>[number]
type Definition = NonNullable<Awaited<ReturnType<typeof converters.findByDevice>>>
type Expose = Exclude<Definition['exposes'], Function>[number]
type State = Record<string, unknown>
type Network = { panID: number; extendedPanID: number[]; networkKey: number[]; channelList: number[] }

const SET = 2
const GET = 4
/** Something that happened, not something that is: it is passed on, and not remembered. */
const HAPPENS = new Set(['action'])
/** How often a device that sleeps is set up again when it is heard, before that is given up. */
const SETUP_TRIES = 5

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

/** Lights, switches, covers and such are groups of values; the rest are values themselves. */
const valuesOf = (exposes: Expose[]): Expose[] =>
  exposes.flatMap((e) => (e.type !== 'composite' && e.features ? valuesOf(e.features as Expose[]) : e.property ? [e] : []))

/**
 * A Zigbee network through a radio on this computer. It starts at the first use and then stays on, because devices report
 * whenever they like. When the radio goes away it is tried again every `retryEvery` milliseconds.
 */
export class ZigbeeService {
  private events = new Set<(event: ZigbeeEvent) => void>()
  private pairings = new Set<(event: ZigbeePairing) => void>()
  private starting?: Promise<Controller>
  private controller?: Controller
  private retry?: ReturnType<typeof setTimeout>
  private stopped = false
  private closing: Promise<void> = Promise.resolve()
  private states: Record<string, State> = {}
  private saving?: ReturnType<typeof setTimeout>
  private definitions = new Map<string, Promise<Definition | undefined>>()
  private setups = new Map<string, number>()

  constructor(
    private config: z.infer<typeof zigbeeSchema>,
    private logger: Logger,
    private retryEvery = 15_000
  ) {}

  async listDevices(): Promise<ZigbeeDevice[]> {
    const controller = await this.start()
    return Promise.all([...controller.getDevicesIterator((d) => d.type !== 'Coordinator')].map((d) => this.summary(d)))
  }

  async getDevice(address: string, refresh = false) {
    const { device, definition, exposes } = await this.find(address)
    if (refresh && definition) await this.ask(device, definition, exposes)
    const state = this.states[address] ?? {}
    return {
      device: await this.summary(device),
      values: exposes.map((e) => ({ ...this.describe(e), value: (state[e.property!] ?? undefined) as ZigbeeValue | undefined })),
    }
  }

  async setValue(address: string, key: string, value: ZigbeeValue, transition?: number) {
    const { device, definition, exposes } = await this.find(address)
    const expose = exposes.find((e) => e.property === key)
    if (!definition || !expose) throw new BadRequestError(`${address} has no ${key}. It has ${exposes.map((e) => e.property).join(', ') || 'nothing yet'}`)
    if (!(expose.access & SET)) throw new BadRequestError(`${key} of ${address} can only be read`)
    const wanted = this.checked(expose, value)
    const { converter, endpoint, name } = this.route(device, definition, expose, 'convertSet')
    const result = await this.reached(address, async () =>
      converter.convertSet!(endpoint, name, wanted, {
        ...this.meta(device, definition),
        message: { [name]: wanted, ...(transition === undefined ? {} : { transition }) },
        endpoint_name: expose.endpoint,
      })
    )
    const changed = Object.entries((result && result.state) ?? {}).map(([k, v]) => {
      const own = `${k}_${expose.endpoint}`
      return [expose.endpoint && exposes.some((e) => e.property === own) ? own : k, v]
    })
    this.report(device, Object.fromEntries(changed))
  }

  async allowPairing(seconds: number) {
    await (await this.start()).permitJoin(seconds)
  }

  async renameDevice(address: string, name: string) {
    const { device } = await this.find(address)
    if (name) device.meta.name = name
    else delete device.meta.name
    device.save()
  }

  async removeDevice(address: string, force = false) {
    const { device } = await this.find(address)
    if (force) {
      device.removeFromDatabase()
      this.left(address)
    } else await this.reached(address, () => device.removeFromNetwork())
    this.forget(address)
  }

  /** Calls `listener` with everything devices report, until the function it returns is called. */
  async onEvent(listener: (event: ZigbeeEvent) => void) {
    return this.listen(this.events, listener)
  }

  /** Calls `listener` when a device joins, is ready, could not be read, or leaves. */
  async onPairing(listener: (event: ZigbeePairing) => void) {
    return this.listen(this.pairings, listener)
  }

  async stop() {
    this.stopped = true
    clearTimeout(this.retry)
    const controller = await this.starting?.catch(() => undefined)
    this.starting = undefined
    if (controller) await this.close(controller)
    await this.closing
    clearTimeout(this.saving)
    if (this.saving) await this.save()
  }

  private listen<T>(listeners: Set<T>, listener: T) {
    listeners.add(listener)
    // A trigger is wired once, when the app starts. The radio may be plugged in later.
    this.start().catch((error) => {
      this.logger.error(`Zigbee: ${messageOf(error)}. Trying again`)
      this.later()
    })
    return () => void listeners.delete(listener)
  }

  private start(): Promise<Controller> {
    if (this.stopped) return Promise.reject(new ServiceUnavailableError('Zigbee has been stopped'))
    this.starting ??= this.open().catch((error) => {
      this.starting = undefined
      throw new ServiceUnavailableError(`The Zigbee radio at ${this.config.port} cannot be used: ${messageOf(error)}`)
    })
    return this.starting
  }

  private later() {
    clearTimeout(this.retry)
    if (this.stopped) return
    this.retry = setTimeout(() => void this.start().then(() => this.logger.info('Zigbee: the radio is back'), () => this.later()), this.retryEvery)
    this.retry.unref?.()
  }

  private async open() {
    // The library keeps its devices in one place, which closing empties.
    await this.closing
    const { folder, port, adapter, baudRate, rtscts } = this.config
    const text = (message: string | (() => string)) => `Zigbee: ${typeof message === 'function' ? message() : message}`
    const quiet = {
      debug: () => {},
      info: (message: string | (() => string)) => this.logger.debug(text(message)),
      warning: (message: string | (() => string)) => this.logger.warn(text(message)),
      // Until the radio is open, what goes wrong is thrown as well, and said once by whoever asked.
      error: (message: string | (() => string)) => (this.controller ? this.logger.error(text(message)) : this.logger.debug(text(message))),
    }
    setLogger(quiet)
    converters.setLogger(quiet)
    await mkdir(folder, { recursive: true })
    const network = await this.network()
    this.states = await this.read<Record<string, State>>('state.json') ?? {}
    const controller = new Controller({
      network,
      transport: { path: port, adapter, baudRate, rtscts },
      databasePath: join(folder, 'devices.db'),
      databaseBackupPath: join(folder, 'devices.db.backup'),
      backupPath: join(folder, 'radio-backup.json'),
      adapter: { disableLED: false },
      acceptJoiningDeviceHandler: async () => true,
    })
    controller.on('message', (message) => void this.received(message).catch((error) => this.logger.error(`Zigbee: a message of ${message.device.ieeeAddr} could not be read: ${messageOf(error)}`)))
    controller.on('deviceJoined', ({ device }) => this.tell({ address: device.ieeeAddr, status: 'found' }))
    controller.on('deviceInterview', ({ device, status }) => void this.interviewed(device, status))
    controller.on('deviceAnnounce', ({ device }) => void this.happened(device, 'deviceAnnounce').then(() => this.setUp(device)))
    controller.on('deviceLeave', ({ ieeeAddr }) => {
      this.left(ieeeAddr)
      this.forget(ieeeAddr)
    })
    controller.on('adapterDisconnected', () => {
      this.logger.error('Zigbee: the radio is gone. Trying again')
      this.starting = undefined
      this.closing = this.close(controller)
      void this.closing.then(() => this.later())
    })
    try {
      await controller.start()
    } catch (error) {
      // It may have opened the port before it failed, and the next try needs that.
      await Promise.resolve((controller as unknown as { adapter?: { stop(): Promise<void> } }).adapter?.stop()).catch(() => {})
      throw error
    }
    this.controller = controller
    for (const device of controller.getDevicesIterator((d) => d.type !== 'Coordinator')) await this.happened(device, 'start')
    return controller
  }

  private async close(controller: Controller) {
    if (this.controller === controller) this.controller = undefined
    for (const device of controller.getDevicesIterator((d) => d.type !== 'Coordinator')) await this.happened(device, 'stop')
    this.definitions.clear()
    // Left running by the library when the radio went away while the network was open.
    clearTimeout((controller as unknown as { permitJoinTimer?: ReturnType<typeof setTimeout> }).permitJoinTimer)
    await controller.stop().catch((error) => this.logger.error(`Zigbee: the radio did not close cleanly: ${messageOf(error)}`))
  }

  /** A network has an identity and a secret key of its own, made once. */
  private async network(): Promise<Network> {
    const known = await this.read<Network>('network.json')
    if (known) return known
    const made = {
      panID: randomInt(1, 0xfffe),
      extendedPanID: [...randomBytes(8)],
      networkKey: [...randomBytes(16)],
      channelList: [this.config.channel],
    }
    await this.write('network.json', made)
    return made
  }

  private async read<T>(name: string): Promise<T | undefined> {
    try {
      return JSON.parse(await readFile(join(this.config.folder, name), 'utf8'))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
      throw new Error(`${join(this.config.folder, name)} cannot be read: ${messageOf(error)}`)
    }
  }

  private async write(name: string, content: unknown) {
    const path = join(this.config.folder, name)
    await writeFile(`${path}.new`, JSON.stringify(content), { mode: 0o600 })
    await rename(`${path}.new`, path)
  }

  private async save() {
    this.saving = undefined
    await this.write('state.json', this.states).catch((error) => this.logger.error(`Zigbee: what devices reported could not be saved: ${messageOf(error)}`))
  }

  private async find(address: string) {
    const device = (await this.start()).getDeviceByIeeeAddr(address)
    if (!device || device.type === 'Coordinator') throw new NotFoundError(`There is no Zigbee device ${address}`)
    const definition = await this.definitionOf(device)
    return { device, definition, exposes: definition ? this.exposesOf(device, definition) : [] }
  }

  private definitionOf(device: Device) {
    // Until it has said what it is, there is nothing to look up, and the answer must not be kept.
    if (device.interviewState !== 'SUCCESSFUL' && !device.modelID) return Promise.resolve(undefined)
    let definition = this.definitions.get(device.ieeeAddr)
    if (!definition) this.definitions.set(device.ieeeAddr, (definition = converters.findByDevice(device as never, true)))
    return definition
  }

  private exposesOf(device: Device, definition: Definition) {
    return valuesOf(typeof definition.exposes === 'function' ? definition.exposes(device as never, {}) : definition.exposes)
  }

  private async summary(device: Device): Promise<ZigbeeDevice> {
    const definition = await this.definitionOf(device)
    return {
      address: device.ieeeAddr,
      name: device.meta.name as string | undefined,
      vendor: definition?.vendor ?? device.manufacturerName,
      model: definition?.model ?? device.modelID,
      description: definition?.description,
      known: !!definition && !definition.generated,
      ready: device.interviewState === 'SUCCESSFUL',
      battery: device.powerSource === 'Battery',
      lastSeen: device.lastSeen ? new Date(device.lastSeen).toISOString() : undefined,
    }
  }

  private describe(e: Expose): ZigbeeValueDescription {
    return {
      key: e.property!,
      label: e.label,
      description: e.description,
      type: e.type,
      writable: !!(e.access & SET),
      ...(e.type === 'numeric' ? { min: e.value_min, max: e.value_max, unit: e.unit } : {}),
      ...(e.type === 'enum' ? { options: e.values } : {}),
      ...(e.type === 'binary' ? { options: [e.value_on, e.value_off] } : {}),
      ...(e.type === 'composite' ? { fields: e.features.map((f) => f.property || f.name) } : {}),
    }
  }

  private checked(e: Expose, value: ZigbeeValue): ZigbeeValue {
    const refuse = (what: string) => new BadRequestError(`${e.property} has to be ${what}, not ${JSON.stringify(value)}`)
    if (e.type === 'binary') {
      if (value === e.value_on || value === e.value_off) return value
      if (typeof value === 'boolean') return value ? e.value_on : e.value_off
      if (e.value_toggle !== undefined && value === e.value_toggle) return value
      throw refuse(`${e.value_on} or ${e.value_off}`)
    }
    if (e.type === 'numeric') {
      if (e.presets?.some((p) => p.value === value)) return value
      const { value_min: min = -Infinity, value_max: max = Infinity } = e
      if (typeof value !== 'number' || value < min || value > max) {
        throw refuse(Number.isFinite(min) && Number.isFinite(max) ? `a number from ${min} to ${max}` : 'a number')
      }
    }
    if (e.type === 'enum' && !e.values.includes(value as string)) throw refuse(`one of ${e.values.join(', ')}`)
    if (e.type === 'text' && typeof value !== 'string') throw refuse('text')
    if (e.type === 'list' && !Array.isArray(value)) throw refuse('a list')
    if (e.type === 'composite' && (typeof value !== 'object' || Array.isArray(value))) {
      throw refuse(`an object with ${e.features.map((f) => f.property || f.name).join(', ')}`)
    }
    return value
  }

  /** Which part of the device a value belongs to, and which part of the library handles it. */
  private route(device: Device, definition: Definition, e: Expose, way: 'convertSet' | 'convertGet') {
    const name = e.endpoint && e.property!.endsWith(`_${e.endpoint}`) ? e.property!.slice(0, -e.endpoint.length - 1) : e.property!
    const converter = definition.toZigbee.find((c) =>
      c[way] && (!c.key || c.key.includes(name)) && (!c.endpoints || (!!e.endpoint && c.endpoints.includes(e.endpoint))))
    if (!converter) throw new BadRequestError(`${e.property} of ${device.ieeeAddr} cannot be ${way === 'convertSet' ? 'set' : 'read'}`)
    const parts = definition.endpoint?.(device as never) ?? {}
    const id = parts[e.endpoint ?? 'default']
    const endpoint = (id === undefined ? undefined : device.getEndpoint(id)) ?? device.endpoints[0]
    if (!endpoint) throw new ServiceUnavailableError(`${device.ieeeAddr} has not finished pairing`)
    return { converter, endpoint: endpoint as never, name }
  }

  private meta(device: Device, definition: Definition) {
    return {
      device: device as never,
      mapped: definition,
      options: {},
      state: this.states[device.ieeeAddr] ?? {},
      publish: (payload: State) => this.report(device, payload),
      deviceExposesChanged: () => {},
    }
  }

  /** Reads everything that can be read. The answers arrive as messages, before the reads end. */
  private async ask(device: Device, definition: Definition, exposes: Expose[]) {
    const asked = new Set<unknown>()
    let failure: unknown
    let answered = false
    for (const e of exposes) {
      if (!(e.access & GET)) continue
      let route
      try {
        route = this.route(device, definition, e, 'convertGet')
      } catch {
        continue
      }
      const once = `${definition.toZigbee.indexOf(route.converter)} ${route.name} ${e.endpoint}`
      if (asked.has(once)) continue
      asked.add(once)
      try {
        await route.converter.convertGet!(route.endpoint, route.name, { ...this.meta(device, definition), message: { [route.name]: '' }, endpoint_name: e.endpoint })
        answered = true
      } catch (error) {
        failure = error
        // It is not there at all: the other questions would each wait as long.
        if (!answered) break
      }
    }
    if (failure && !answered) await this.reached(device.ieeeAddr, () => Promise.reject(failure))
  }

  private async reached<T>(address: string, act: () => Promise<T>): Promise<T> {
    try {
      return await act()
    } catch (error) {
      if (error instanceof BadRequestError) throw error
      throw new ServiceUnavailableError(`${address} did not do it. It may be asleep, without power or out of reach: ${messageOf(error)}`)
    }
  }

  private async received(message: Parameters<Parameters<Controller['on']>[1]>[0] & Record<string, any>) {
    const device: Device = message.device
    if (device.type === 'Coordinator' || device.interviewState === 'IN_PROGRESS') return
    const definition = await this.definitionOf(device)
    if (!definition) return
    const payload: State = {}
    for (const converter of definition.fromZigbee) {
      if (converter.cluster !== message.cluster || ![converter.type].flat().includes(message.type)) continue
      const { state, device: of, deviceExposesChanged, publish } = this.meta(device, definition)
      const read = await converter.convert(definition, message as never, publish, {}, { state, device: of, deviceExposesChanged })
      if (read) Object.assign(payload, read)
    }
    if (Object.keys(payload).length) {
      converters.postProcessConvertedFromZigbeeMessage(definition, payload, {}, device as never)
      this.report(device, payload)
    }
    // Something on a battery only listens just after it has spoken.
    await this.setUp(device)
  }

  private report(device: Device, payload: State) {
    const { ieeeAddr: address } = device
    const state = (this.states[address] ??= {})
    for (const [key, value] of Object.entries(payload)) {
      if (value === undefined || value === null) continue
      if (!HAPPENS.has(key)) state[key] = value
      // Some devices follow a press with an empty one.
      else if (value === '') continue
      const event = { address, name: device.meta.name as string | undefined, key, value: value as ZigbeeValue }
      for (const listener of this.events) listener(event)
    }
    this.saving ??= setTimeout(() => void this.save(), 5000)
    this.saving.unref?.()
  }

  private tell(event: ZigbeePairing) {
    for (const listener of this.pairings) listener(event)
  }

  private left(address: string) {
    this.tell({ address, status: 'left' })
  }

  private forget(address: string) {
    this.definitions.delete(address)
    this.setups.delete(address)
    delete this.states[address]
    this.saving ??= setTimeout(() => void this.save(), 5000)
    this.saving.unref?.()
  }

  private async interviewed(device: Device, status: 'started' | 'successful' | 'failed') {
    this.definitions.delete(device.ieeeAddr)
    if (status === 'started') return
    if (status === 'successful') {
      delete device.meta.setUp
      this.setups.delete(device.ieeeAddr)
      await this.happened(device, 'deviceInterview')
      await this.setUp(device)
      // So that there is something to show right away. It is a courtesy: the device works without.
      if (device.powerSource !== 'Battery') await this.getDevice(device.ieeeAddr, true).catch(() => {})
    }
    const { vendor, model, description } = await this.summary(device)
    this.tell({ address: device.ieeeAddr, status: status === 'successful' ? 'ready' : 'failed', vendor, model, description })
  }

  /** Tells the device what to report by itself, once. */
  private async setUp(device: Device) {
    const { ieeeAddr: address } = device
    const definition = await this.definitionOf(device)
    const tries = this.setups.get(address) ?? 0
    if (!definition?.configure || device.meta.setUp === definition.version || device.interviewState !== 'SUCCESSFUL' || tries >= SETUP_TRIES) return
    const coordinator = this.controller?.getDevicesByType('Coordinator')[0]?.endpoints[0]
    if (!coordinator || tries < 0) return
    this.setups.set(address, -1)
    try {
      await definition.configure(device as never, coordinator as never, definition)
      device.meta.setUp = definition.version
      device.save()
      this.setups.delete(address)
    } catch (error) {
      this.setups.set(address, tries + 1)
      this.logger.warn(`Zigbee: ${address} could not be set up to report by itself: ${messageOf(error)}`)
    }
  }

  /** Some devices need something done when these happen, such as Tuya ones that ask for the time. */
  private async happened(device: Device, type: 'start' | 'stop' | 'deviceAnnounce' | 'deviceInterview') {
    try {
      const definition = await this.definitionOf(device)
      const { state, options, deviceExposesChanged } = definition ? this.meta(device, definition) : { state: {}, options: {}, deviceExposesChanged: () => {} }
      const data = { device: device as never, state, options, deviceExposesChanged }
      const event = type === 'stop' ? { type, data: { ieeeAddr: device.ieeeAddr } } : type === 'deviceInterview' ? { type, data: { ...data, status: 'successful' as const } } : { type, data }
      await converters.onEvent(event)
      await definition?.onEvent?.(event)
    } catch (error) {
      this.logger.warn(`Zigbee: ${device.ieeeAddr} at ${type}: ${messageOf(error)}`)
    }
  }
}
