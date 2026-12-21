import { z } from 'zod'
import { defineVariable } from '@pikku/core/variable'

export const stripeApiUrlSchema = z.string().optional()
export const environmentIdSchema = z.string().optional()
export const stageIdSchema = z.string().optional()

defineVariable({
  name: 'stripe_api_url',
  displayName: 'Stripe API URL',
  description: 'Overrides the Stripe API base URL, for example to point at stripe-mock',
  variableId: 'STRIPE_API_URL',
  schema: stripeApiUrlSchema,
})

defineVariable({
  name: 'environment_id',
  displayName: 'Environment ID',
  description: 'Tags created Stripe objects so one environment ignores another environment’s objects',
  variableId: 'ENVIRONMENT_ID',
  schema: environmentIdSchema,
})

defineVariable({
  name: 'fabric_stage_id',
  displayName: 'Stage ID',
  description: 'Fallback for ENVIRONMENT_ID',
  variableId: 'FABRIC_STAGE_ID',
  schema: stageIdSchema,
})
