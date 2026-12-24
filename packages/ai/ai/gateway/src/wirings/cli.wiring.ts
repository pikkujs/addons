import { wireCLI, pikkuCLICommand, pikkuCLIRender } from '#pikku/cli'
import {
  checkStore,
  startGateway,
  bootstrapTenant,
  checkpointWriter,
  transferWriter,
  maintainTenant,
  operatorRPC,
} from '../functions/operator.function.js'

const json = pikkuCLIRender((_services, result) =>
  console.log(JSON.stringify(result))
)
wireCLI({
  program: 'pikku-gateway',
  auth: false,
  render: json,
  commands: {
    init: pikkuCLICommand({
      parameters: '<directory>',
      func: checkStore,
      description: 'Initialize the gateway database',
    }),
    check: pikkuCLICommand({
      parameters: '<directory>',
      func: checkStore,
      description: 'Verify the installed database schema',
    }),
    serve: pikkuCLICommand({
      parameters: '<directory>',
      func: startGateway,
      description: 'Start the gateway',
    }),
    bootstrap: pikkuCLICommand({
      parameters: '<directory> <tenant>',
      func: bootstrapTenant,
      description: 'Create the local tenant owner',
    }),
    checkpoint: pikkuCLICommand({
      parameters: '<directory> <tenant>',
      func: checkpointWriter,
      description: 'Inspect the tenant writer checkpoint',
    }),
    transfer: pikkuCLICommand({
      parameters: '<directory> <tenant>',
      func: transferWriter,
      description: 'Transfer the drained writer with a checkpoint from stdin',
    }),
    maintain: pikkuCLICommand({
      parameters: '<directory> <tenant>',
      func: maintainTenant,
      description: 'Expire abandoned attempts and drain the outbox',
    }),
    rpc: pikkuCLICommand({
      parameters: '<directory> <tenant> <operation>',
      func: operatorRPC,
      description: 'Run a local addon operation with JSON from stdin',
    }),
  },
})
