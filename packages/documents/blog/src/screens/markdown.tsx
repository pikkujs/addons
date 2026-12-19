import { asI18n, type I18nNode } from '@pikku/react'
import { Children, Component, isValidElement, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** The words inside rendered markdown are the author's, so each text piece is marked as outside data here, once. */
const outside = (children: ReactNode): I18nNode => {
  const parts: I18nNode[] = []
  for (const child of Children.toArray(children)) {
    if (typeof child === 'string') parts.push(asI18n(child))
    else if (typeof child === 'number' || isValidElement(child)) parts.push(child)
  }
  return parts
}

const REMARK_PLUGINS = [remarkGfm]

/*
 * Raw HTML stays off (react-markdown's default), links may only be web or mail,
 * and images are left out, so opening a preview loads nothing.
 */
const SAFE_LINK = /^(https?:|mailto:)/i
const safeUrl = (url: string) => (SAFE_LINK.test(url.trim()) ? url : '')
const DISALLOWED = ['img']

const COMPONENTS: Components = {
  p: ({ children }) => <p className="break-words">{outside(children)}</p>,
  h1: ({ children }) => <h2 className="text-lg font-bold">{outside(children)}</h2>,
  h2: ({ children }) => <h3 className="text-base font-bold">{outside(children)}</h3>,
  h3: ({ children }) => <h4 className="font-bold">{outside(children)}</h4>,
  h4: ({ children }) => <h4 className="font-semibold">{outside(children)}</h4>,
  h5: ({ children }) => <h5 className="font-semibold">{outside(children)}</h5>,
  h6: ({ children }) => <h6 className="font-semibold">{outside(children)}</h6>,
  ul: ({ children }) => <ul className="list-disc ps-5">{outside(children)}</ul>,
  ol: ({ children, start }) => (
    <ol start={start} className="list-decimal ps-5">
      {outside(children)}
    </ol>
  ),
  li: ({ children }) => <li className="break-words">{outside(children)}</li>,
  a: ({ children, href }) => (
    <a href={href || undefined} className="underline" target="_blank" rel="noopener noreferrer">
      {outside(children)}
    </a>
  ),
  blockquote: ({ children }) => <blockquote className="border-s-2 border-border ps-3 text-muted-foreground">{outside(children)}</blockquote>,
  hr: () => <hr className="border-border" />,
  pre: ({ children }) => (
    <pre dir="ltr" className="overflow-x-auto rounded bg-secondary p-3 font-mono">
      {outside(children)}
    </pre>
  ),
  code: ({ children, className }) => (
    <code dir="ltr" className={`${className ?? ''} rounded bg-secondary px-1 font-mono break-words`}>
      {outside(children)}
    </code>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">{outside(children)}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-border bg-secondary px-2 py-1 text-start font-semibold">{outside(children)}</th>,
  td: ({ children }) => <td className="border border-border px-2 py-1">{outside(children)}</td>,
}

interface BoundaryProps {
  source: string
  fallback: I18nNode
  children: I18nNode
}

/**
 * Some input makes the parser throw while rendering, such as thousands of nested
 * quotes. Caught here, the editor around the preview stays mounted with its text.
 * A change of text tries again.
 */
class PreviewBoundary extends Component<BoundaryProps, { source: string; failed: boolean }> {
  state = { source: this.props.source, failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  static getDerivedStateFromProps({ source }: BoundaryProps, state: { source: string }) {
    return source === state.source ? null : { source, failed: false }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export function MarkdownPreview({ source, fallback }: { source: string; fallback: I18nNode }) {
  return (
    <PreviewBoundary source={source} fallback={fallback}>
      <div className="flex min-w-0 flex-col gap-2">
        <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={COMPONENTS} urlTransform={safeUrl} disallowedElements={DISALLOWED} unwrapDisallowed>
          {source}
        </ReactMarkdown>
      </div>
    </PreviewBoundary>
  )
}
