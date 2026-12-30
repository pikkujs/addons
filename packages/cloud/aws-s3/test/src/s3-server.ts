import { GenericContainer, Wait } from 'testcontainers'

export const credentials = {
  accessKeyId: 'test-access-key',
  secretAccessKey: 'test-secret-key',
}

/** A real S3 server that checks signatures. */
export const startS3Server = async () => {
  const container = await new GenericContainer('chrislusf/seaweedfs:4.50')
    .withExposedPorts(8333)
    .withCopyContentToContainer([
      {
        target: '/s3.json',
        content: JSON.stringify({
          identities: [
            {
              name: 'test',
              credentials: [
                {
                  accessKey: credentials.accessKeyId,
                  secretKey: credentials.secretAccessKey,
                },
              ],
              actions: ['Admin', 'Read', 'Write', 'List', 'Tagging'],
            },
            { name: 'anonymous', actions: ['Read:public'] },
          ],
        }),
      },
    ])
    .withCommand(['server', '-dir=/data', '-s3', '-s3.config=/s3.json'])
    .withWaitStrategy(
      Wait.forHttp('/', 8333).forStatusCodeMatching((code) => code < 500)
    )
    .withStartupTimeout(60_000)
    .start()

  return {
    endpoint: `http://${container.getHost()}:${container.getMappedPort(8333)}`,
    stop: () => container.stop(),
  }
}
