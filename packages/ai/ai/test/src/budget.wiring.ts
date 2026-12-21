import { ref } from '#pikku/function'
import { wireHTTP } from '#pikku/http'
import { wireCLI, pikkuCLICommand } from '#pikku/cli'
import { pikkuMiddleware, addGlobalMiddleware } from '#pikku/middleware'

const verifyKey = pikkuMiddleware(
  async ({ aiGateway }, { http, setInitialSession }, next) => {
    const authorization = http?.request?.header('authorization')
    if (authorization?.startsWith('Bearer ')) {
      setInitialSession?.(await aiGateway.authenticate(authorization.slice(7)))
    }
    await next()
  }
)
addGlobalMiddleware([verifyKey])
wireHTTP({
  method: 'get',
  route: '/v1/budget-status',
  func: ref('ai:getBudgetStatus'),
})
wireCLI({
  program: 'pikku-gateway',
  commands: {
    budget: {
      description: 'Inspect spending limits',
      subcommands: {
        status: pikkuCLICommand({
          description: 'Inspect remaining budget',
          options: { model: { description: 'Model identifier' } },
          func: ref('ai:getBudgetStatus'),
        }),
      },
    },
  },
})
