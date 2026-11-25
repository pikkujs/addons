import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { isValidElement, type ReactNode } from 'react'
import { renderMarkdown, safeHref } from '../../src/screens/markdown.js'

interface Rendered {
  tags: string[]
  hrefs: string[]
  text: string
  props: string[]
}

/** Walks the element tree the preview returns, which is everything React would put in the page. */
const render = (source: string): Rendered => {
  const found: Rendered = { tags: [], hrefs: [], text: '', props: [] }
  const walk = (node: ReactNode) => {
    if (Array.isArray(node)) return node.forEach(walk)
    if (typeof node === 'string') {
      found.text += node
    } else if (isValidElement<Record<string, unknown>>(node)) {
      assert.equal(typeof node.type, 'string')
      found.tags.push(node.type as string)
      found.props.push(...Object.keys(node.props))
      if (typeof node.props.href === 'string') found.hrefs.push(node.props.href)
      walk(node.props.children as ReactNode)
    }
  }
  walk(renderMarkdown(source) as ReactNode)
  return found
}

describe('editor markdown preview', () => {
  test('raw HTML stays text and never becomes an element or an HTML property', () => {
    const source = '<img src=x onerror=alert(1)>\n\n# <script>alert(2)</script>\n\n```\n<iframe></iframe>\n```'
    const out = render(source)
    assert.deepEqual(out.tags, ['p', 'h1', 'pre', 'code'])
    assert.ok(out.text.includes('<img src=x onerror=alert(1)>'))
    assert.ok(out.text.includes('<script>alert(2)</script>'))
    assert.ok(!out.props.includes('dangerouslySetInnerHTML'))
    assert.ok(!out.props.includes('src'))
  })

  test('only http, https, mailto and site paths become links', () => {
    for (const href of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', 'vbscript:x', 'file:///etc', 'java\tscript:x', '\u0001javascript:x', '\\\\host\\x']) {
      assert.equal(safeHref(href), null, JSON.stringify(href))
    }
    for (const href of ['https://example.com/', 'http://example.com/', 'mailto:a@example.com', '/post/old', 'images/a.png']) {
      assert.equal(safeHref(href), href)
    }
    assert.deepEqual(render('[a](javascript:alert) [b](https://example.com/b) **[c](data:x)**').hrefs, ['https://example.com/b'])
  })

  test('an image is shown as a link, so the preview loads nothing', () => {
    const out = render('![pic](https://tracker.example/p.png)')
    assert.deepEqual(out.tags, ['p', 'a'])
    assert.equal(out.text, '[pic]')
  })

  test('the common blocks and inline marks render', () => {
    const out = render('## Title\n\ntext **bold** *soft* `x`\n\n- a\n- b\n\n1. c\n\n> quoted')
    assert.deepEqual(out.tags, ['h2', 'p', 'strong', 'em', 'code', 'ul', 'li', 'li', 'ol', 'li', 'blockquote'])
  })

  test('long runs of unmatched markers at the body limit finish quickly', () => {
    const started = Date.now()
    for (const unit of ['*', '_', '`', '[', '![', '[a](', '**a', '_a ', '> ', '- ', '#', '```\n']) {
      render(unit.repeat(Math.floor(200_000 / unit.length)))
    }
    assert.ok(Date.now() - started < 20_000, `${Date.now() - started}ms`)
  })
})
