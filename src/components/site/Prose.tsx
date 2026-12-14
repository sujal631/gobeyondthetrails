import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import { slugify } from '@/fields/slug'

type Node = { type?: string; tag?: string; text?: string; children?: Node[] }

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

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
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
