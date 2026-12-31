# @pikku/addon-zigbee

Zigbee lights, buttons, sensors and plugs, through a radio on this computer. No hub and no cloud.

| | |
|---|---|
| `allowPairing` | Opens the network to new devices for a short time |
| `listDevices` | Every device, with its name and what it is |
| `getDevice` | What a device last reported, and what can be set on it |
| `setValue` | Switches, dims, colours, heats or moves something |
| `renameDevice`, `removeDevice` | |
| `deviceEvent` (trigger) | A button press, motion, an open door, a temperature: fires when a device reports it |
| `devicePairing` (trigger) | A device joined, is ready, could not be read, or left |

## Setup

Set the variable `ZIGBEE`:

```json
{ "port": "/dev/ttyUSB0", "adapter": "zstack", "folder": "/var/lib/my-app/zigbee" }
```

- `port` is the serial port of the radio, or `tcp://192.168.1.30:6638` for one on the network. On Linux, the user that runs
  the app has to be in the group `dialout`.
- `adapter` is `zstack` for Texas Instruments radios (CC2652), `ember` for Silicon Labs (EFR32), `deconz` for ConBee.
- `folder` holds the network: its secret key, its devices and what they last reported. **Back it up.** Without it every
  device has to be paired again.

Only one program can use a radio, so run the add-on in one process.

## Pairing

Call `allowPairing`, then reset the device as its manual says. `devicePairing` reports it as `found`, then as `ready`.

## Listening

```ts
wireTrigger({ name: 'hall-button', func: hallLightOn, description: 'The button in the hall is pressed' })
wireTriggerSource({ name: 'hall-button', func: deviceEvent, input: { addresses: ['0x000b57fffe000002'], keys: ['action'] } })
```

Something on a battery sleeps, and only hears a message just after it was used.

## The library inside

`vendor/zigbee.js` is [zigbee-herdsman](https://github.com/Koenkk/zigbee-herdsman) with the device files of
[zigbee-herdsman-converters](https://github.com/Koenkk/zigbee-herdsman-converters), packed into one file by `bun run bundle`
so that it also works in a program built with `bun build --compile`. Two parts are replaced: the native serial driver, and
`zigbee-on-host`, which is GPL. `vendor/LICENSES.txt` has the licences of what is inside.

The tests run against a pretend radio (`test/src/pretend-radio.ts`), so they need no hardware.
