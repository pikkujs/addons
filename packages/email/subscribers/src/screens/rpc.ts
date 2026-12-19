import { m } from '@/i18n/messages'
import { asI18n, usePikkuRPC, type I18nString } from '@pikku/react'
import { useMemo } from 'react'
import type { z } from 'zod'
import type * as audience from '../lib/audience.schemas.js'
import type * as broadcast from '../lib/broadcast.schemas.js'

export type Templates = z.infer<typeof broadcast.ListTemplatesOutput>['templates']
export type Template = Templates[number]
export type Lists = z.infer<typeof audience.ListListsOutput>['lists']
export type Tags = z.infer<typeof audience.ListTagsOutput>['tags']
export type Preview = z.infer<typeof broadcast.PreviewOutput>
export type Broadcast = z.infer<typeof broadcast.ListBroadcastsOutput>['broadcasts'][number]
export type BroadcastDetail = z.infer<typeof broadcast.GetBroadcastOutput>

interface Calls {
  listBroadcastTemplates: [Record<string, never>, { templates: Templates }]
  listLists: [Record<string, never>, { lists: Lists }]
  listTags: [Record<string, never>, { tags: Tags }]
  previewBroadcast: [z.infer<typeof broadcast.PreviewInput>, Preview]
  sendTestEmail: [z.infer<typeof broadcast.TestSendInput>, { to: string }]
  sendBroadcast: [z.infer<typeof broadcast.SendBroadcastInput>, { broadcastId: string; recipientCount: number }]
  listBroadcasts: [z.infer<typeof broadcast.ListBroadcastsInput>, { broadcasts: Broadcast[] }]
  getBroadcast: [z.infer<typeof broadcast.GetBroadcastInput>, BroadcastDetail]
  haltBroadcast: [z.infer<typeof broadcast.HaltBroadcastInput>, { ok: boolean }]
  resumeBroadcast: [z.infer<typeof broadcast.ResumeBroadcastInput>, { ok: boolean }]
}

export type Call = <Name extends keyof Calls>(name: Name, input: Calls[Name][0]) => Promise<Calls[Name][1]>

type Invoke = <Result>(name: string, data: unknown) => Promise<Result>

/** The addon's functions, under the name it is wired as. */
export const useSubscribers = (): Call => {
  const rpc = usePikkuRPC() as unknown as { invoke: Invoke }
  return useMemo(
    () =>
      <Name extends keyof Calls>(name: Name, input: Calls[Name][0]) =>
        rpc.invoke<Calls[Name][1]>(`subscribers:${name}`, input),
    [rpc]
  )
}

const ERRORS: Record<string, () => I18nString> = {
  TEMPLATE_CHANGED: () => m.subscribers_error__template_changed(),
  AUDIENCE_CHANGED: () => m.subscribers_error__audience_changed(),
  ALREADY_SENT: () => m.subscribers_error__already_sent(),
  NO_RECIPIENTS: () => m.subscribers_error__no_recipients(),
  TOO_MANY_RECIPIENTS: () => m.subscribers_error__too_many_recipients(),
  TEMPLATE_NOT_FOUND: () => m.subscribers_error__template_not_found(),
  TEMPLATE_NOT_SENDABLE: () => m.subscribers_error__template_not_sendable(),
  TEST_RECIPIENT_NOT_SET: () => m.subscribers_error__test_recipient_not_set(),
  NOTHING_TO_RESUME: () => m.subscribers_error__nothing_to_resume(),
  NOTHING_TO_HALT: () => m.subscribers_error__nothing_to_halt(),
}

export const errorCode = (error: unknown): string | undefined =>
  error instanceof Error ? /^([A-Z_]+):/.exec(error.message)?.[1] : undefined

export const errorText = (error: unknown): I18nString => {
  const known = ERRORS[errorCode(error) ?? '']
  if (known) return known()
  const message = error instanceof Error ? error.message : String(error)
  return asI18n(message)
}
