import { ref } from '#pikku/function'
import { wireHTTP } from '#pikku/http'

/** The route SUBSCRIBERS_ONE_CLICK_URL points at, wired as the README shows. */
wireHTTP({ method: 'post', route: '/unsubscribe/one-click', func: ref('subscribers:unsubscribe'), auth: false })
