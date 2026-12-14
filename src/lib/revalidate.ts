import { revalidatePath } from 'next/cache'

/**
 * Refresh the cached public pages after an edit in the Studio, so changes
 * appear immediately instead of up to a minute later. Outside a Next.js
 * request (seed script, CLI) there is no cache to clear, so errors are ignored.
 */
export const revalidateSite = () => {
  try {
    revalidatePath('/', 'layout')
  } catch {
    /* not running inside Next.js */
  }
}

export const revalidateAfterChange = () => [
  ({ doc }: { doc: unknown }) => {
    revalidateSite()
    return doc
  },
]
export const revalidateAfterDelete = () => [
  ({ doc }: { doc: unknown }) => {
    revalidateSite()
    return doc
  },
]
