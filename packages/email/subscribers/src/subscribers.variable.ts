import { defineVariable } from '@pikku/core/variable'
import { addressSchema, urlSchema } from './lib/config.schemas.js'

defineVariable({
  name: 'subscribersConfirmUrl',
  displayName: 'Confirmation page URL',
  description: 'The page of your app that confirms a signup. The token is appended as ?token=.',
  variableId: 'SUBSCRIBERS_CONFIRM_URL',
  schema: urlSchema,
})

defineVariable({
  name: 'subscribersUnsubscribeUrl',
  displayName: 'Unsubscribe page URL',
  description: 'The page of your app that unsubscribes. The signed token is appended as ?token=.',
  variableId: 'SUBSCRIBERS_UNSUBSCRIBE_URL',
  schema: urlSchema,
})

defineVariable({
  name: 'subscribersOneClickUrl',
  displayName: 'One-click unsubscribe URL',
  description:
    'A POST route of your app that calls unsubscribe, used for the List-Unsubscribe-Post header. The signed token is appended as ?token=.',
  variableId: 'SUBSCRIBERS_ONE_CLICK_URL',
  schema: urlSchema,
  optional: true,
})

defineVariable({
  name: 'subscribersFrom',
  displayName: 'Sender address',
  description: 'The From address of every email the addon sends. Left out, your email service chooses.',
  variableId: 'SUBSCRIBERS_FROM',
  schema: addressSchema,
  optional: true,
})

defineVariable({
  name: 'subscribersTestRecipient',
  displayName: 'Test email recipient',
  description: 'The only address a test send can go to.',
  variableId: 'SUBSCRIBERS_TEST_RECIPIENT',
  schema: addressSchema,
  optional: true,
})
