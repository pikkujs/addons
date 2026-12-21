import { pikkuSessionlessFunc } from '#pikku/function'

export const onChange = pikkuSessionlessFunc<
  { event: string; table: string; data: any },
  void
>({
  func: async (_services, { event, data }) => {
    onChangedMessages.push({ event, data })
  },
})

export const onChangedMessages: Array<{ event: string; data: any }> = []
