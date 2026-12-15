/**
 * Netlify writes a note about itself into the <head> of every page it serves.
 * React expects the page exactly as it built it, so that note made every admin
 * page load fail its check (error #418) and be drawn a second time. Next.js runs
 * this file before React starts, so the note is gone by then.
 */
for (const node of [...document.head.childNodes]) {
  if (node.nodeType !== Node.COMMENT_NODE || !(node as Comment).data.includes('hosted on Netlify')) continue
  // The line breaks added around it count too.
  for (const side of [node.previousSibling, node.nextSibling]) {
    if (side?.nodeType === Node.TEXT_NODE && !side.textContent?.trim()) side.remove()
  }
  node.remove()
}

export {}
