import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { JSDOM } from 'jsdom'
import { act, createElement, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MarkdownPreview } from '../../src/screens/markdown.js'

// An error boundary only works in a client render, so this needs a DOM, in place before react-dom/client loads.
const dom = new JSDOM('<!doctype html><div id="root"></div>')
Object.assign(globalThis, { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true })
const { createRoot } = await import('react-dom/client')
after(() => dom.window.close())

/** Ten thousand nested quotes: the parser overflows the stack on it. */
const OVERFLOWS = '> '.repeat(10_000)

test('text the preview cannot render leaves the editor and its text in place, and a change recovers', async () => {
  assert.throws(
    () => renderToStaticMarkup(createElement(MarkdownPreview, { source: OVERFLOWS, fallback: null })),
    RangeError,
    'the input still breaks the parser, so this test still exercises the boundary'
  )

  let type: (text: string) => void = () => {}
  /** Holds the text above the preview, as the post editor does. */
  const Editor = () => {
    const [text, setText] = useState('**before**')
    type = setText
    return createElement(
      'form',
      null,
      createElement('textarea', { value: text, readOnly: true }),
      createElement(MarkdownPreview, { source: text, fallback: createElement('p', { role: 'alert' }) })
    )
  }

  const container = dom.window.document.getElementById('root')!
  const caught: unknown[] = []
  const root = createRoot(container, { onCaughtError: (error) => caught.push(error) })
  const textarea = () => container.querySelector('textarea')!.value
  const failed = () => container.querySelector('[role=alert]') !== null

  await act(async () => root.render(createElement(Editor)))
  assert.equal(container.querySelector('strong')?.textContent, 'before')

  await act(async () => type(OVERFLOWS))
  assert.ok(failed())
  assert.equal(textarea(), OVERFLOWS)
  assert.ok(caught.some((error) => error instanceof RangeError))

  await act(async () => type('**after**'))
  assert.ok(!failed())
  assert.equal(container.querySelector('strong')?.textContent, 'after')
  assert.equal(textarea(), '**after**')

  await act(async () => root.unmount())
})
