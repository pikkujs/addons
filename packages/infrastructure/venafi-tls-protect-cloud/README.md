# @pikku/addon-venafi-tls-protect-cloud

Consume the Venafi TLS Protect Cloud API.

## Use it

```bash
bun add @pikku/addon-venafi-tls-protect-cloud
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'venafi-tls-protect-cloud', package: '@pikku/addon-venafi-tls-protect-cloud' })
```

## Variables

- `VENAFI_TLS_PROTECT_CLOUD_BASE_URL` — The base URL for the Venafi TLS Protect Cloud API.

## Credentials

Each user connects their own.

- `venafiTlsProtectCloud` — Consume the Venafi TLS Protect Cloud API.

## Functions

- `certificateDelete` — Delete certificates.
- `certificateDownload` — Download a certificate.
- `certificateGetMany` — Get many certificates.
- `certificateGet` — Get a certificate by id.
- `certificateRenew` — Renew a certificate.
- `certificateRequestCreate` — Create a certificate request.
- `certificateRequestGetMany` — Get many certificate requests.
- `certificateRequestGet` — Get a certificate request by id.
