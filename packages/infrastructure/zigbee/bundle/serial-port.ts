// The serial port for the Zigbee library, without its native driver: that one calls uv_poll_init, which Bun does not have.
// `stty` sets the line; the port is then read and written as the file it is.
import { execFile } from 'node:child_process'
import { constants } from 'node:fs'
import { open, type FileHandle } from 'node:fs/promises'
import { promisify } from 'node:util'
import type { BindingInterface, BindingPortInterface, OpenOptions } from '@serialport/bindings-interface'

const run = promisify(execFile)
const stty = (path: string, ...args: string[]) => run('stty', [process.platform === 'darwin' ? '-f' : '-F', path, ...args])
const canceled = () => Object.assign(new Error('The port was closed'), { canceled: true })

class Port implements BindingPortInterface {
  isOpen = true
  private reading: Promise<unknown> = Promise.resolve()
  constructor(readonly openOptions: Required<OpenOptions>, private file: FileHandle) {}
  async read(buffer: Buffer, offset: number, length: number) {
    let empty = 0
    while (this.isOpen) {
      const from = performance.now()
      const read = this.file.read(buffer, offset, length, null)
      this.reading = read.catch(() => {})
      const { bytesRead } = await read
      if (bytesRead) return { buffer, bytesRead }
      // A quiet line waits 0.2 s before it answers "nothing". Nothing at once, again and again, is a stick that was pulled out.
      empty = performance.now() - from < 20 ? empty + 1 : 0
      if (empty > 20) throw new Error('The Zigbee radio was disconnected')
    }
    throw canceled()
  }
  async write(buffer: Buffer) {
    for (let at = 0; at < buffer.length; ) {
      if (!this.isOpen) throw canceled()
      at += (await this.file.write(buffer, at, buffer.length - at, null)).bytesWritten
    }
  }
  async close() { this.isOpen = false; await this.reading; await this.file.close() }
  async update({ baudRate }: { baudRate: number }) { await stty(this.openOptions.path, String(baudRate)) }
  async set() {}
  async get() { return { cts: false, dsr: false, dcd: false } }
  async getBaudRate() { return { baudRate: this.openOptions.baudRate } }
  async flush() {}
  async drain() {}
}

export const serialPort: BindingInterface = {
  list: async () => [],
  open: async (options) => {
    const file = await open(options.path, constants.O_RDWR | constants.O_NOCTTY)
    try {
      await stty(options.path, String(options.baudRate), 'raw', '-echo', 'cs8', '-parenb', '-cstopb', 'clocal',
        options.rtscts ? 'crtscts' : '-crtscts', options.xon ? 'ixon' : '-ixon', options.xoff ? 'ixoff' : '-ixoff', 'min', '0', 'time', '2')
    } catch (error) { await file.close(); throw error }
    return new Port(options as Required<OpenOptions>, file)
  },
}
/** What the library asks its driver for. */
export const autoDetect = () => serialPort
