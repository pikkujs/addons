import { z } from 'zod'
import { defineSecret } from '@pikku/core/secret'

export const shopifySecretsSchema = z.object({
  shopDomain: z.string().describe('Store domain (e.g., mystore.myshopify.com)'),
  accessToken: z.string().describe('Admin API access token'),
})

export type ShopifySecrets = z.infer<typeof shopifySecretsSchema>

defineSecret({
  name: 'shopify',
  displayName: 'Shopify API',
  description: 'Your store domain (like mystore.myshopify.com) and its Admin API access token. Let this app read and change your Shopify store.',
  docsUrl: 'https://help.shopify.com/en/manual/apps/app-types/custom-apps',
  secretId: 'SHOPIFY_CREDENTIALS',
  schema: shopifySecretsSchema,
})
