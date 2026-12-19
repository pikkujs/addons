import { pikkuServices } from '#pikku/setup'

import '../.pikku/pikku-bootstrap.gen.js'

// logger, variables and secrets come from the platform layer: the test passes
// them in as existing services.
export const createSingletonServices = pikkuServices(async () => ({}))
