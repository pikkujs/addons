// Takes the place of zigbee-on-host, which is GPL. The library uses it for the radio kind "zoh", which this add-on does
// not offer, and for this one function: reading what battery-free switches (Green Power) send.
import { createDecipheriv } from 'node:crypto'

/**
 * Decrypts AES-128-CCM* (Zigbee specification, annex A) with a 13 byte nonce. The last `tagLength` bytes of `data` are the
 * integrity code. As in the original it is returned rather than checked: the library ignores it.
 */
export const aes128CcmStar = (tagLength: number, key: Buffer, nonce: Buffer, data: Buffer): [Buffer, Buffer] => {
  // Counter 0 covers the integrity code, and the message starts at counter 1.
  const from = (counter: number, bytes: Buffer) =>
    createDecipheriv('aes-128-ctr', key, Buffer.concat([Buffer.of(1), nonce, Buffer.of(0, counter)])).update(bytes)
  const end = data.length - tagLength
  return [from(0, data.subarray(end)), from(1, data.subarray(0, end))]
}
