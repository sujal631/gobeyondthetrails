import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'
import { Editor } from './Editor'

/** "Edit my site": the real site, full screen, editable where it stands. */
export function EditSite({ initPageResult, searchParams }: AdminViewServerProps) {
  // Custom admin views are not protected by default.
  if (!initPageResult.req.user) redirect('/admin/login?redirect=%2Fadmin%2Fedit-site')
  // Only addresses of this site's own pages are accepted.
  const asked = searchParams?.page
  const start = typeof asked === 'string' && /^\/((trips|journal|destinations)(\/[a-z0-9-]+)?|about|work-with-me)?$/.test(asked) ? asked : '/'
  return <Editor start={start} />
}
