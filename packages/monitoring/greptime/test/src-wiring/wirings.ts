import { wireAddon } from '#pikku/addon'
import { wireHTTP } from '#pikku/http'
import { installed, roundtrip } from '../src/functions.js'

wireAddon({
  name: 'greptime',
  package: '@pikku/addon-greptime',
})

wireHTTP({ method: 'post', route: '/roundtrip', auth: false, func: roundtrip })
wireHTTP({ method: 'get', route: '/installed', auth: false, func: installed })
