import { Children, isValidElement, type ReactNode } from 'react'
import { arrangeByKey, cleanLayout } from '@/lib/layout'

/**
 * A page's blocks, with its sections (those marked `data-space`) in the order
 * chosen in the Studio. Done on the server, so nothing moves after loading.
 */
export function Arranged({ layout, page, children }: { layout: unknown; page: string; children: ReactNode }) {
  const order = cleanLayout(layout).sections[page]
  return <>{arrangeByKey(Children.toArray(children), order, (child) => (isValidElement<{ 'data-space'?: string }>(child) ? child.props['data-space'] : undefined))}</>
}
