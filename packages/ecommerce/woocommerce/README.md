# @pikku/addon-woocommerce

Consume the WooCommerce REST API (products, orders, customers).

## Use it

```bash
bun add @pikku/addon-woocommerce
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'woocommerce', package: '@pikku/addon-woocommerce' })
```

## Variables

- `WOOCOMMERCE_BASE_URL` — The base URL for the WooCommerce API.

## Credentials

Each user connects their own.

- `woocommerce` — Consume the WooCommerce REST API (products, orders, customers).

## Shared credentials

Connected once for the whole app.

- `woocommerceWebhookSecret` — The secret set on the WooCommerce webhook.

## Functions

- `customerCreate` — Create a customer.
- `customerDelete` — Delete a customer.
- `customerGetAll` — Get many customers.
- `customerGet` — Get a customer.
- `customerUpdate` — Update a customer.
- `orderCreate` — Create an order.
- `orderDelete` — Delete an order.
- `orderGetAll` — Get many orders.
- `orderGet` — Get an order.
- `orderUpdate` — Update an order.
- `productCreate` — Create a product.
- `productDelete` — Delete a product.
- `productGetAll` — Get many products.
- `productGet` — Get a product.
- `productUpdate` — Update a product.
- `woocommerceWebhookReceive` — Read a WooCommerce webhook into trigger events.
