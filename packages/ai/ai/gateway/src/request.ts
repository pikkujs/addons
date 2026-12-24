import { PikkuFetchHTTPRequest } from '@pikku/core/http'

// These come from the accepting socket. Neither can be supplied in a header.
export class GatewayRequest extends PikkuFetchHTTPRequest {
  readonly signal: AbortSignal
  constructor(
    request: Request,
    readonly listener: 'inference' | 'management'
  ) {
    super(request, { maxBodySize: 1024 * 1024 })
    this.signal = request.signal
  }
}
