import { z } from 'zod'
import { defineVariable } from '@pikku/core/variable'

export const theHiveBaseUrlSchema = z
  .string()
  .url()
  .regex(/^https:\/\/[a-zA-Z0-9.-]+(?::[0-9]{1,5})?\/api$/)
  .default('https://thehive.example.com/api')

defineVariable({
  name: 'THE_HIVE_BASE_URL',
  displayName: 'TheHive Base URL',
  description: 'The base URL for the TheHive API.',
  variableId: 'THE_HIVE_BASE_URL',
  schema: theHiveBaseUrlSchema,
})
