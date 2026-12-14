/**
 * Marks a piece of text with the field it comes from, so the Studio's
 * "Edit my site" screen can change it in place. Invisible to visitors.
 */
export function Ed({ id, children }: { id: string; children: React.ReactNode }) {
  return <span data-edit={id}>{children}</span>
}
