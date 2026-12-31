import { pikkuSessionlessFunc } from '#pikku/function'

export const deviceEvents: { interface: string; address: string; key: string; value: boolean | number | string }[] = []

export const onDeviceEvent = pikkuSessionlessFunc<
  { interface: string; address: string; key: string; value: boolean | number | string },
  void
>({
  func: async (_services, event) => {
    deviceEvents.push(event)
  },
})
