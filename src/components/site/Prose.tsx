import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import { slugify } from '@/fields/slug'

type Node = { type?: string; tag?: string; text?: string; format?: number | string; listType?: string; children?: Node[] }

const textOf = (n: Node): string => (n.text ?? '') + (n.children ?? []).map(textOf).join('')

/** The h2 headings of a rich-text document, with the ids `Prose` gives them (for a contents list). */
export function headingsOf(data: unknown): { id: string; text: string }[] {
  const root = (data as { root?: Node } | null)?.root
  return (root?.children ?? [])
    .filter((n) => n.type === 'heading' && n.tag === 'h2')
    .map((n) => textOf(n).trim())
    .filter(Boolean)
    .map((text) => ({ id: slugify(text), text }))
}

/*
 * Editorial blocks, written as plain lists in the Studio:
 *   every item starts with "✓"            → a "Do" list (green ticks)
 *   every item starts with "✕"            → a "Don't" list (crosses)
 *   every item starts with "★"            → highlight cards
 *   every item starts with **Bold label:** → a facts card ("At a glance")
 *   a numbered list                       → the route, drawn as a trail of stops
 */
type Kind = 'do' | 'dont' | 'highlights' | 'facts' | null
const MARKS: [Kind, RegExp][] = [
  ['do', /^\s*[✓✔]\s*/],
  ['dont', /^\s*[✕✗✘×]\s*/],
  ['highlights', /^\s*[★☆]\s*/],
]
const firstText = (n: Node): Node | undefined => (n.type === 'text' ? n : (n.children ?? []).map(firstText).find(Boolean))
const isBoldLabel = (item: Node) => {
  const f = item.children?.[0]
  return f?.type === 'text' && ((Number(f.format) || 0) & 1) === 1 && /:\s*$/.test(f.text ?? '')
}
function listKind(items: Node[]): Kind {
  if (!items.length) return null
  for (const [kind, re] of MARKS) if (items.every((it) => re.test(firstText(it)?.text ?? ''))) return kind
  if (items.every(isBoldLabel)) return 'facts'
  return null
}
/** A copy of the item with its leading mark removed from the first text. */
function stripMark(item: Node, re: RegExp): Node {
  let done = false
  const walk = (n: Node): Node => {
    if (done) return n
    if (n.type === 'text') {
      done = true
      return { ...n, text: (n.text ?? '').replace(re, '') }
    }
    return { ...n, children: (n.children ?? []).map(walk) }
  }
  return walk(item)
}

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  list: (args) => {
    const node = args.node as unknown as Node
    const items = (node.children ?? []).filter((c) => c.type === 'listitem')
    const kind = node.listType === 'bullet' ? listKind(items) : null
    if (node.listType === 'number') {
      return <ol className="route-list">{args.nodesToJSX({ nodes: args.node.children })}</ol>
    }
    if (kind === 'facts') {
      return (
        <dl className="facts-card">
          {items.map((it, i) => {
            const [label, ...rest] = it.children ?? []
            return (
              <div key={i}>
                <dt>{(label?.text ?? '').replace(/:\s*$/, '')}</dt>
                <dd>{args.nodesToJSX({ nodes: rest.map((r, j) => (j === 0 && r.type === 'text' ? { ...r, text: (r.text ?? '').replace(/^\s+/, '') } : r)) as never })}</dd>
              </div>
            )
          })}
        </dl>
      )
    }
    if (kind) {
      const re = MARKS.find(([k]) => k === kind)![1]
      const cls = kind === 'do' ? 'do-list' : kind === 'dont' ? 'dont-list' : 'highlight-list'
      return (
        <ul className={cls}>
          {items.map((it, i) => (
            <li key={i}>{args.nodesToJSX({ nodes: (stripMark(it, re).children ?? []) as never })}</li>
          ))}
        </ul>
      )
    }
    return defaultConverters.list ? (typeof defaultConverters.list === 'function' ? defaultConverters.list(args) : null) : null
  },
  heading: ({ node, nodesToJSX }) => {
    const Tag = (['h2', 'h3', 'h4', 'h5', 'h6'].includes(node.tag) ? node.tag : 'h2') as 'h2'
    return (
      <Tag id={node.tag === 'h2' ? slugify(textOf(node as Node)) : undefined} className="anchor-target">
        {nodesToJSX({ nodes: node.children })}
      </Tag>
    )
  },
})

/** Rich text in the journal's reading style; h2s get anchor ids. */
export function Prose({ data, className = 'prose-journal' }: { data: unknown; className?: string }) {
  if (!data) return null
  return <RichText data={data as Parameters<typeof RichText>[0]['data']} converters={converters} className={className} />
}
