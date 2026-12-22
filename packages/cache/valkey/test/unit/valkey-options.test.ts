import { describe, expect, test } from 'bun:test'
import { valkeyOptionsFromUrl } from '../../src/valkey-options.js'

describe('valkeyOptionsFromUrl', () => {
  test('takes the login, the host, the port and the database from the URL', () => {
    const options = valkeyOptionsFromUrl('redis://stage-one:p%40ss@127.0.0.1:6390/7')
    expect(options).toMatchObject({ host: '127.0.0.1', port: 6390, username: 'stage-one', password: 'p@ss', db: 7, tls: undefined })
  })

  test('valkey:// is redis://, valkeys:// is rediss://, and no path is database 0', () => {
    expect(valkeyOptionsFromUrl('valkey://localhost').db).toBe(0)
    expect(valkeyOptionsFromUrl('valkeys://u:p@cache.example.com:6380/2').tls).toEqual({})
  })

  test('never asks INFO to check it is ready: a user locked to one database is not given it', () => {
    expect(valkeyOptionsFromUrl('redis://127.0.0.1/1').enableReadyCheck).toBe(false)
  })

  test('a host that is not this machine needs a password and TLS', () => {
    expect(() => valkeyOptionsFromUrl('redis://u:p@cache.example.com/1')).toThrow(/needs a password and rediss/)
    expect(() => valkeyOptionsFromUrl('rediss://cache.example.com/1')).toThrow(/needs a password and rediss/)
  })

  test('refuses another scheme, a query, and a database that is not a number', () => {
    expect(() => valkeyOptionsFromUrl('http://127.0.0.1/1')).toThrow(/must start with/)
    expect(() => valkeyOptionsFromUrl('redis://127.0.0.1/1?keyPrefix=x:')).toThrow(/takes no query/)
    expect(() => valkeyOptionsFromUrl('redis://127.0.0.1/one')).toThrow(/whole number/)
    expect(() => valkeyOptionsFromUrl('not a url')).toThrow(/not a URL/)
  })

  test('no error carries the password', () => {
    for (const url of ['redis://u:hunter2@cache.example.com/1', 'redis://u:hunter2@127.0.0.1/x', 'ftp://u:hunter2@127.0.0.1/1']) {
      expect(() => valkeyOptionsFromUrl(url)).toThrow()
      try {
        valkeyOptionsFromUrl(url)
      } catch (error) {
        expect(String((error as Error).message)).not.toContain('hunter2')
      }
    }
  })
})
