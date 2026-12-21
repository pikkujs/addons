import { describe, test } from 'node:test'
import assert from 'node:assert/strict'

import { ocrExtract } from './extract.function.js'

const call = (services: unknown, data: unknown) => (ocrExtract as any).func(services, data)

const document = { type: 'document_url', documentUrl: 'https://example.com/invoice.pdf' }

describe('mistral ocrExtract', () => {
  test('asks for the annotation against the given schema and parses it', async () => {
    let received: any
    const mistral = {
      ocr: {
        process: async (request: unknown) => {
          received = request
          return { model: 'mistral-ocr-latest', documentAnnotation: '{"total":12.5}' }
        },
      },
    }
    const result = await call(
      { mistral },
      { document, model: 'mistral-ocr-latest', schemaName: 'invoice', schema: { type: 'object' }, prompt: 'totals only' }
    )
    assert.deepEqual(result, { model: 'mistral-ocr-latest', annotation: { total: 12.5 } })
    assert.equal(received.documentAnnotationFormat.jsonSchema.name, 'invoice')
    assert.equal(received.documentAnnotationFormat.jsonSchema.strict, true)
    assert.equal(received.documentAnnotationPrompt, 'totals only')
  })

  test('returns null when Mistral found nothing to annotate', async () => {
    const mistral = { ocr: { process: async () => ({ model: 'm', documentAnnotation: null }) } }
    const result = await call({ mistral }, { document, model: 'm', schemaName: 'x', schema: {} })
    assert.equal(result.annotation, null)
  })

  test('names the problem when the annotation is not JSON', async () => {
    const mistral = { ocr: { process: async () => ({ model: 'm', documentAnnotation: 'not json' }) } }
    await assert.rejects(
      call({ mistral }, { document, model: 'm', schemaName: 'x', schema: {} }),
      /not valid JSON/
    )
  })
})
