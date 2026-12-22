import { test, expect } from 'bun:test'
import { fixture, completion } from './fixture.js'
// CPU-only, local files supplied by the operator. llama-completion supplies
// real output and counters. The test adapter supplies the OpenAI envelope.
const binary = process.env.LLAMA_COMPLETION,
  model = process.env.LLAMA_MODEL
test.skipIf(!binary || !model)(
  'local llama.cpp produces text and an offline usage event',
  async () => {
    const { post, account } = await fixture(
      async (req) => {
        const { messages, max_completion_tokens } = (await req.json()) as any
        const p = Bun.spawn(
          [
            binary!,
            '--device',
            'none',
            '-ngl',
            '0',
            '-m',
            model!,
            '-t',
            '2',
            '--temp',
            '0',
            '--no-display-prompt',
            '-n',
            String(max_completion_tokens),
            '-p',
            messages[0].content,
          ],
          { stdout: 'pipe', stderr: 'pipe', signal: req.signal }
        )
        const [out, stats, code] = await Promise.all([
          new Response(p.stdout).text(),
          new Response(p.stderr).text(),
          p.exited,
        ])
        expect(code).toBe(0)
        const prompt_tokens = Number(
          stats.match(/prompt eval time .*?\/\s*(\d+) tokens/)?.[1]
        )
        const total_tokens = Number(
          stats.match(/total time .*?\/\s*(\d+) tokens/)?.[1]
        )
        expect(total_tokens).toBeGreaterThan(prompt_tokens)
        const c = completion()
        c.choices[0].message.content = out.trim()
        return Response.json({
          ...c,
          usage: {
            prompt_tokens,
            completion_tokens: total_tokens - prompt_tokens,
            total_tokens,
          },
        })
      },
      { mode: 'local', payer: 'local', cache: 'none', timeoutMs: 30000 }
    )
    const r = await post({
      model: 'demo',
      messages: [{ role: 'user', content: 'The capital of France is' }],
      max_completion_tokens: 8,
    })
    expect(r.status).toBe(200)
    expect(await r.text()).toContain('Paris')
    const [event] = (await account.listUsageEvents({})).items
    expect(event.providerCostMicros).toBe(0)
    expect(event.usage!.outputTokens).toBeGreaterThan(0)
  },
  30000
)
