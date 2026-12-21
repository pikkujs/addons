import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MarkdownPreview } from '../../src/screens/markdown.js'

/** The HTML the preview puts in the page. */
const render = (source: string): string => renderToStaticMarkup(createElement(MarkdownPreview, { source, fallback: null }))

const tags = (html: string): string[] => [...html.matchAll(/<([a-z][a-z0-9]*)/g)].map((match) => match[1]!)
const hrefs = (html: string): string[] => [...html.matchAll(/ href="([^"]*)"/g)].map((match) => match[1]!)

describe('editor markdown preview', () => {
  test('raw HTML shows as text and never becomes an element', () => {
    const html = render(
      [
        '<img src=x onerror=alert(1)>',
        '<script>alert(2)</script>',
        '<iframe src="https://evil.example"></iframe>',
        'inline <a href="javascript:alert(3)" onclick="alert(4)">x</a> text',
        '# heading <style>body{}</style>',
        '```\n<object></object>\n```',
      ].join('\n\n')
    )
    for (const tag of tags(html)) assert.ok(['div', 'p', 'h2', 'pre', 'code'].includes(tag), `${tag} in ${html}`)
    assert.ok(!/<[^>]*\son[a-z]+=/i.test(html), 'no event handler attributes')
    for (const shown of ['&lt;script&gt;', '&lt;img src=x onerror=alert(1)&gt;', '&lt;object&gt;']) {
      assert.ok(html.includes(shown), shown)
    }
  })

  test('only http, https and mailto addresses become links', () => {
    const unsafe = [
      '[a](javascript:alert(1))',
      '[b](JaVaScRiPt:alert(1))',
      '[c](data:text/html,x)',
      '[d](vbscript:x)',
      '[e](file:///etc/passwd)',
      '[f](java&#x09;script:alert(1))',
      '[g](&#x6A;avascript:alert(1))',
      '<javascript:alert(1)>',
      '[h][ref]\n\n[ref]: javascript:alert(1)',
      '[i](//evil.example)',
      '[j](/relative)',
    ]
    assert.deepEqual(hrefs(render(unsafe.join('\n\n'))), [])
    assert.deepEqual(hrefs(render('[a](https://example.com/a) [b](http://example.com/b) [c](mailto:a@example.com)')), [
      'https://example.com/a',
      'http://example.com/b',
      'mailto:a@example.com',
    ])
    assert.match(render('[a](https://example.com/)'), /target="_blank" rel="noopener noreferrer"/)
  })

  test('images are left out, so the preview loads nothing', () => {
    const html = render('![pic](https://tracker.example/p.png)\n\n![ref][i]\n\n[i]: https://tracker.example/q.png\n\n[![linked](https://tracker.example/r.png)](https://example.com/)')
    assert.ok(!tags(html).includes('img'))
    assert.ok(!html.includes('tracker.example'), html)
    assert.ok(!/\ssrc(set)?=/.test(html))
  })

  test('common and GitHub-flavoured markdown renders', () => {
    const found = tags(render('## T\n\n**b** *i* `c` ~~d~~\n\n- a\n\n1. c\n\n> q\n\n| h |\n|---|\n| v |'))
    for (const tag of ['h3', 'strong', 'em', 'code', 'del', 'ul', 'ol', 'li', 'blockquote', 'table', 'th', 'td']) {
      assert.ok(found.includes(tag), tag)
    }
  })
})
