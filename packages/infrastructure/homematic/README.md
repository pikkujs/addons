# @pikku/addon-homematic

Homematic and Homematic IP devices, through a CCU3, RaspberryMatic or OpenCCU on your network. No cloud: it talks to the
CCU directly.

| | |
|---|---|
| `listDevices` | Every device and channel, with the names and rooms given on the CCU |
| `getChannel` | What a channel reports now, and what can be set on it |
| `setValue` | Switches, dims, heats or moves something |
| `deviceEvent` (trigger) | A key press, motion, an open window, a temperature: fires when a device reports it |

## Setup

1. On the CCU, under **Settings, Control panel, Configure firewall**, allow this computer to use the **XML-RPC API**
   (full access, or restricted access with its address).
2. Set the variable `HOMEMATIC`: `{ "host": "192.168.1.20" }`.
3. Set the secret `HOMEMATIC_LOGIN` to a user of the CCU: `{ "username": "…", "password": "…" }`. Without it devices have
   only addresses, because names and rooms are behind the sign-in of the CCU.

Events are delivered by the CCU to port `9125` of this computer (`callbackPort`), so the CCU has to reach it. In a container,
publish that port and set `callbackHost` to the address of the computer.

Heating groups and wired devices are read when `interfaces` names them:
`["HmIP-RF", "BidCos-RF", "BidCos-Wired", "VirtualDevices"]`.

With `"tls": true` the encrypted ports of the CCU are used. It signs its own certificate, so give that as `certificate` (PEM).
Without `tls` the sign-in crosses your network unencrypted.

## Listening

```ts
wireTrigger({ name: 'hall-button', func: hallLightOn, description: 'The button in the hall is pressed' })
wireTriggerSource({
  name: 'hall-button',
  func: deviceEvent,
  input: { addresses: ['000A1B2C3D4E5F:1'], keys: ['PRESS_SHORT'] },
})
```

A CCU forgets who is listening when it restarts. The add-on checks every 30 seconds and signs on again.

## Trying it without a CCU

`sh test/emulate-ccu.sh` starts OpenCCU, the software a CCU3 runs, in a container, with 50 virtual buttons and no radio.
For many kinds of devices, [pydevccu](https://github.com/sukramj/pydevccu) imitates about 400 types.
