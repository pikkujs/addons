import { createServer, type AddressInfo, type Server, type Socket } from 'node:net'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const from = (path: string) => require(`zigbee-herdsman/dist/adapter/z-stack/${path}`)
const DEFINITION = from('znp/definition.js').default as Record<number, { name: string; ID: number; request?: Field[]; response?: Field[]; zdoClusterId?: number }[]>
const Buffalo = from('znp/buffaloZnp.js').default
const Structs = from('structs/index.js')
type Field = { name: string; parameterType: number }

const SYS = 1, AF = 4, ZDO = 5, UTIL = 7, APP_CNF = 15
/** Names of what the radio keeps in its own memory. */
const NIB = 33, EXTENDED_PAN_ID = 45, ACTIVE_KEY = 58, ALTERNATE_KEY = 59, NETWORK_KEY = 98, NWKKEY = 130, PANID = 131, CHANLIST = 132, STARTUP = 3
const u16 = (n: number) => Buffer.of(n & 0xff, n >> 8)
const eui = (address: string) => Buffer.from(address.slice(2), 'hex').reverse()
const text = (s: string) => ({ type: 0x42, value: Buffer.concat([Buffer.of(s.length), Buffer.from(s)]) })

export type PretendDevice = {
  address: string
  short: number
  /** 0x8e: powered and always listening. 0x80: on a battery. */
  capabilities: number
  inputs: number[]
  outputs: number[]
  endpoints: number[]
  attributes: Record<string, { type: number; value: Buffer }>
  asleep?: boolean
  got: { endpoint: number; cluster: number; command: number; data: Buffer }[]
  reports: number[]
}

const device = (address: string, short: number, model: string, more: Partial<PretendDevice>, maker = 'IKEA of Sweden'): PretendDevice => ({
  address, short, capabilities: 0x8e, inputs: [], outputs: [], endpoints: [1], got: [], reports: [], ...more,
  attributes: {
    '0/0': { type: 0x20, value: Buffer.of(3) },
    '0/4': text(maker),
    '0/5': text(model),
    '0/7': { type: 0x30, value: Buffer.of(more.capabilities === 0x80 ? 3 : 1) },
    '0/16384': text('2.3.075'),
    ...more.attributes,
  },
})
export const bulb = () => device('0x000b57fffe000001', 0x1111, 'TRADFRI bulb E27 opal 1000lm', {
  inputs: [0, 3, 4, 5, 6, 8],
  attributes: { '6/0': { type: 0x10, value: Buffer.of(0) }, '8/0': { type: 0x20, value: Buffer.of(100) } },
})
export const button = () => device('0x000b57fffe000002', 0x2222, 'TRADFRI on/off switch', {
  capabilities: 0x80, inputs: [0, 1, 3], outputs: [3, 6, 8], attributes: { '1/33': { type: 0x20, value: Buffer.of(87) } },
})
/** A wall switch with two buttons, each a part of its own. */
export const wallSwitch = () => device('0x00158d0000000003', 0x3333, 'lumi.ctrl_neutral2', {
  endpoints: [1, 2, 3], inputs: [0, 6], attributes: { '6/0': { type: 0x10, value: Buffer.of(0) } },
}, 'LUMI')

/**
 * A TI Zigbee radio (Z-Stack 3) as its serial port shows it, over TCP, with devices around it. It answers with its own
 * reading of the protocol; only the names and field types of the radio's commands come from the library.
 */
export class PretendRadio {
  port = 0
  open = false
  memory = new Map<number, Buffer>([[NWKKEY, Buffer.alloc(24)]])
  devices: PretendDevice[] = []
  calls: string[] = []
  private started = false
  private endpoints = new Set<number>()
  private server?: Server
  private socket?: Socket
  private sequence = 0

  async start(port = 0) {
    this.server = createServer((socket) => {
      this.socket = socket
      let rest = Buffer.alloc(0)
      socket.on('error', () => {})
      socket.on('data', (data) => {
        rest = Buffer.concat([rest, data])
        while (rest.length) {
          if (rest[0] !== 0xfe) { rest = rest.subarray(1); continue }
          if (rest.length < 5 || rest.length < rest[1]! + 5) return
          const frame = rest.subarray(0, rest[1]! + 5)
          rest = rest.subarray(frame.length)
          if (frame.subarray(1).reduce((a, b) => a ^ b, 0)) throw new Error('A frame with a wrong checksum')
          this.answer(frame[2]! & 0x1f, frame[3]!, Buffer.from(frame.subarray(4, -1)))
        }
      })
    })
    await new Promise<void>((done) => this.server!.listen(port, '127.0.0.1', done))
    this.port = (this.server!.address() as AddressInfo).port
  }
  async stop() {
    this.socket?.destroy()
    await new Promise((done) => (this.server ? this.server.close(done) : done(undefined)))
  }

  join(d: PretendDevice) {
    if (!this.devices.includes(d)) this.devices.push(d)
    this.tell(ZDO, 'tcDeviceInd', { nwkaddr: d.short, extaddr: d.address, parentaddr: 0 })
    this.raw(0x45, 193, Buffer.concat([u16(d.short), u16(d.short), eui(d.address), Buffer.of(d.capabilities)]))
  }
  leave(d: PretendDevice) {
    this.tell(ZDO, 'leaveInd', { srcaddr: d.short, extaddr: d.address, request: 0, removechildren: 0, rejoin: 0 })
  }
  /** A device sends a command of its own, such as "on" from a button. */
  command(d: PretendDevice, cluster: number, id: number, data = Buffer.alloc(0)) {
    this.hear(d, cluster, Buffer.concat([Buffer.of(0x11, ++this.sequence & 0xff, id), data]))
  }
  /** A device reports a value by itself. */
  attribute(d: PretendDevice, cluster: number, id: number) {
    const { type, value } = d.attributes[`${cluster}/${id}`]!
    this.hear(d, cluster, Buffer.concat([Buffer.of(0x18, ++this.sequence & 0xff, 0x0a), u16(id), Buffer.of(type), value]))
  }

  private raw(first: number, id: number, data: Buffer) {
    const body = Buffer.concat([Buffer.of(data.length, first, id), data])
    if (!this.socket?.destroyed) this.socket?.write(Buffer.concat([Buffer.of(0xfe), body, Buffer.of(body.reduce((a, b) => a ^ b, 0))]))
  }
  private pack(fields: Field[], values: Record<string, unknown>) {
    const buffalo = new Buffalo(Buffer.alloc(250))
    for (const f of fields) buffalo.write(f.parameterType, values[f.name], {})
    return Buffer.from(buffalo.getWritten())
  }
  private tell(system: number, name: string, values: Record<string, unknown>) {
    const c = DEFINITION[system]!.find((x) => x.name === name)!
    this.raw(0x40 | system, c.ID, this.pack(c.request!, values))
  }
  private hear(d: PretendDevice, cluster: number, data: Buffer, endpoint = 1) {
    this.tell(AF, 'incomingMsg', {
      groupid: 0, clusterid: cluster, srcaddr: d.short, srcendpoint: endpoint, dstendpoint: 1, wasbroadcast: 0, linkquality: 120,
      securityuse: 0, timestamp: 0, transseqnumber: 0, len: data.length, data,
    })
  }

  private answer(system: number, id: number, data: Buffer) {
    const c = DEFINITION[system]!.find((x) => x.ID === id && (x.request || x.zdoClusterId !== undefined))!
    this.calls.push(c.name)
    if (c.zdoClusterId !== undefined) return this.zdo(c.zdoClusterId, id, data)
    const buffalo = new Buffalo(data)
    const p: Record<string, any> = {}
    c.request!.forEach((f, i) => { p[f.name] = buffalo.read(f.parameterType, { length: p[c.request![i - 1]?.name ?? ''] }) })
    const reply = (values: Record<string, unknown>) => this.raw(0x60 | system, id, this.pack(c.response!, values))
    const running = () => setTimeout(() => { this.started = true; this.tell(ZDO, 'stateChangeInd', { state: 9 }) }, 5)
    const item = this.memory.get(p.id)
    switch (c.name) {
      case 'ping': return reply({ capabilities: 0x0579 })
      case 'version': return reply({ transportrev: 2, product: 1, majorrel: 2, minorrel: 7, maintrel: 1, revision: 20240710 })
      case 'getExtAddr': return reply({ extaddress: '0x00124b0000000001' })
      case 'resetReq':
        if (this.memory.get(STARTUP)?.[0] === 3) for (const key of [NIB, ACTIVE_KEY, ALTERNATE_KEY]) this.memory.delete(key)
        this.started = false
        this.endpoints.clear()
        return this.tell(SYS, 'resetInd', { reason: 0, transportrev: 2, productid: 1, majorrel: 2, minorrel: 7, hwrev: 1 })
      case 'osalNvLength': return reply({ length: item?.length ?? 0 })
      case 'osalNvReadExt': { const value = item!.subarray(p.offset, p.offset + 240); return reply({ status: 0, len: value.length, value }) }
      case 'osalNvItemInit': { const made = Buffer.alloc(p.len); made.set(p.initvalue); this.memory.set(p.id, made); return reply({ status: 9 }) }
      case 'osalNvWriteExt': item!.set(p.value, p.offset); return reply({ status: 0 })
      case 'osalNvDelete': this.memory.delete(p.id); return reply({ status: 0 })
      case 'nvLength': return reply({ len: 0 })
      case 'bdbStartCommissioning': reply({ status: 0 }); this.found(); return void running()
      case 'startupFromApp': reply({ status: 0 }); return void running()
      case 'getDeviceInfo': return reply({ status: 0, ieeeaddr: '0x00124b0000000001', shortaddr: 0, devicetype: 7, devicestate: this.started ? 9 : 0, numassocdevices: 0, assocdeviceslist: [] })
      case 'extNwkInfo': return reply({ shortaddr: 0, devstate: 9, panid: this.memory.get(PANID)!.readUInt16LE(), parentaddr: 0, extendedpanid: '0x00124b0000000001', parentextaddr: '0x0000000000000000', channel: this.channel() })
      case 'register': this.endpoints.add(p.endpoint); return reply({ status: 0 })
      case 'extFindGroup': return reply({ status: 1, groupid: 0, namelen: 0, groupname: Buffer.alloc(0) })
      case 'assocGetWithAddress': return reply({ nwkaddr: 0xfffe, addridx: 0, noderelation: 255 })
      case 'dataRequest': {
        reply({ status: 0 })
        const d = this.devices.find((x) => x.short === p.dstaddr)
        // 0xf0: the message ran out while waiting for a sleeping device, 0xe9: nobody confirmed it.
        this.tell(AF, 'dataConfirm', { status: !d ? 0xe9 : d.asleep ? 0xf0 : 0, endpoint: p.srcendpoint, transid: p.transid })
        return void (d && !d.asleep && this.zcl(d, p.clusterid, p.data, p.destendpoint))
      }
      default: return reply({ status: 0 })
    }
  }

  private channel() { return Math.log2(this.memory.get(CHANLIST)!.readUInt32LE()) }
  /** The network now exists, with what was written to the radio before. */
  private found() {
    const nib = Structs.nib()
    nib.nwkPanId = this.memory.get(PANID)!.readUInt16LE()
    nib.nwkLogicalChannel = this.channel()
    nib.channelList = this.memory.get(CHANLIST)!.readUInt32LE()
    nib.extendedPANID = Buffer.from(this.memory.get(EXTENDED_PAN_ID)!).reverse()
    this.memory.set(NIB, Buffer.from(nib.serialize('aligned')))
    for (const key of [ACTIVE_KEY, ALTERNATE_KEY]) this.memory.set(key, Buffer.concat([Buffer.of(0), this.memory.get(NETWORK_KEY)!]))
  }

  /** What a device says about itself (Zigbee device profile). */
  private zdo(cluster: number, id: number, data: Buffer) {
    this.raw(0x65, id, Buffer.of(0))
    if (cluster === 54) {
      this.open = data[3] !== 0
      return this.raw(0x45, 182, Buffer.concat([u16(0), Buffer.of(0)]))
    }
    const short = data.readUInt16LE(0)
    const d = this.devices.find((x) => x.short === short)
    const say = (...parts: Buffer[]) => this.raw(0x45, id | 0x80, Buffer.concat([u16(short), Buffer.of(0), ...parts]))
    const list = (ids: number[]) => Buffer.concat([Buffer.of(ids.length), ...ids.map(u16)])
    const simple = (endpoint: number, inputs: number[], outputs: number[]) => {
      const body = Buffer.concat([Buffer.of(endpoint), u16(0x0104), u16(5), Buffer.of(0), list(inputs), list(outputs)])
      return say(u16(short), Buffer.of(body.length), body)
    }
    if (short !== 0 && (!d || d.asleep)) return
    if (cluster === 5) { const all = d ? d.endpoints : [...this.endpoints]; return say(u16(short), Buffer.of(all.length, ...all)) }
    if (cluster === 4) return simple(data[4]!, d?.inputs ?? [], d?.outputs ?? [])
    if (cluster === 2) return say(u16(short), Buffer.of(d!.capabilities === 0x80 ? 2 : 1, 0x40, d!.capabilities), u16(0x117c), Buffer.of(82), u16(82), u16(0), u16(82), Buffer.of(0))
    if (cluster === 52) { this.devices = this.devices.filter((x) => x !== d) }
    return say()
  }

  /** What a device does with a message (Zigbee cluster library). */
  private zcl(d: PretendDevice, cluster: number, data: Buffer, endpoint: number) {
    const own = (data[0]! & 3) === 1
    const at = data[0]! & 4 ? 3 : 1
    const [sequence, command] = [data[at]!, data[at + 1]!]
    const rest = data.subarray(at + 2)
    const back = (id: number, body: Buffer) => this.hear(d, cluster, Buffer.concat([Buffer.of(0x18, sequence, id), body]), endpoint)
    if (own) {
      d.got.push({ endpoint, cluster, command, data: Buffer.from(rest) })
      if (cluster === 6) d.attributes['6/0']!.value = Buffer.of(command === 2 ? 1 - d.attributes['6/0']!.value[0]! : command)
      if (cluster === 8 && (command === 0 || command === 4)) d.attributes['8/0']!.value = Buffer.of(rest[0]!)
      if (!(data[0]! & 0x10)) back(0x0b, Buffer.of(command, 0))
    } else if (command === 0) {
      const ids = Array.from({ length: rest.length / 2 }, (_, i) => rest.readUInt16LE(i * 2))
      back(1, Buffer.concat(ids.flatMap((id) => {
        const a = d.attributes[`${cluster}/${id}`]
        return a ? [u16(id), Buffer.of(0, a.type), a.value] : [u16(id), Buffer.of(0x86)]
      })))
    } else if (command === 6) {
      d.reports.push(cluster)
      back(7, Buffer.of(0))
    } else if (command === 2) back(4, Buffer.of(0))
  }
}

export const until = async (done: () => unknown, ms = 8000) => {
  const end = Date.now() + ms
  while (!(await done())) {
    if (Date.now() > end) throw new Error(`Waited ${ms} ms for ${done}`)
    await new Promise((r) => setTimeout(r, 5))
  }
}
