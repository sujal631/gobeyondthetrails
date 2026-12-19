/**
 * The buttons the editor puts on the page itself: "+ Add" on rows of cards,
 * "Spacing" and ↑ ↓ on sections, and "Move" and "Hide" on cards. They only exist
 * inside the editor's frame; visitors never get them.
 */
import { CARD_LISTS, PINNED } from '@/lib/layout'

export type Kind = 'trips' | 'posts' | 'destinations'

export const KINDS: Record<Kind, { one: string; base: string }> = {
  trips: { one: 'trip', base: '/trips' },
  posts: { one: 'story', base: '/journal' },
  destinations: { one: 'place', base: '/destinations' },
}

/** Sections whose cards can be added to. */
const ADD_IN: Record<string, Kind> = {
  'home.trips': 'trips',
  'home.stories': 'posts',
  'home.places': 'destinations',
  'trips.board': 'trips',
  'journal.stories': 'posts',
  'journal.places': 'destinations',
  'places.list': 'destinations',
  'about.places': 'destinations',
  'work.recent': 'posts',
}

const FLAG_SECTIONS = ['home.cover', 'home.why', 'about.why']

/** The sections of a page that can change places, in the order they are shown. */
export const movable = (doc: Document) => [...doc.querySelectorAll<HTMLElement>('[data-space]')].filter((el) => !PINNED.has(el.dataset.space!))

const CARD_LINK = /^\/(trips|journal|destinations)\/([a-z0-9-]+)$/

/**
 * Finds a section's row of cards and marks each entry (`data-card`), so it can be
 * moved. The entry is whatever element the cards share a parent through.
 */
function markRow(section: HTMLElement) {
  const links = [...section.querySelectorAll<HTMLAnchorElement>('a[href]')].filter((a) => CARD_LINK.test(a.getAttribute('href')!) && !a.closest('.st-tools'))
  if (new Set(links.map((a) => a.getAttribute('href'))).size < 2) return
  let parent = links[0].parentElement!
  while (parent !== section && !links.every((a) => parent.contains(a))) parent = parent.parentElement!
  for (const a of links) {
    let item: HTMLElement = a
    while (item.parentElement !== parent) item = item.parentElement!
    item.dataset.card ??= a.getAttribute('href')!.match(CARD_LINK)![2]
  }
  parent.dataset.cardlist = section.dataset.space
}

export function addTools(doc: Document) {
  const button = (label: string, tool: string, arg: string, className = '', title = '') => {
    const b = doc.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.dataset.tool = tool
    b.dataset.arg = arg
    b.className = className
    if (title) {
      b.title = title
      b.setAttribute('aria-label', title)
    }
    return b
  }
  const positioned = (el: HTMLElement) => {
    if (doc.defaultView!.getComputedStyle(el).position === 'static') el.style.position = 'relative'
  }
  const canMove = movable(doc).length > 1

  // A finger needs something to aim at: every changeable photo says so.
  const chipped = new Set<HTMLElement>()
  doc.querySelectorAll<HTMLElement>('[data-photo]').forEach((photo) => {
    const holder = photo.closest<HTMLElement>('.hero-stage, [data-photo-behind]') ?? photo
    if (chipped.has(holder) || !photo.offsetWidth) return
    chipped.add(holder)
    positioned(holder)
    holder.appendChild(button('Change photo', 'photo', photo.dataset.photo!, 'st-cam'))
  })

  doc.querySelectorAll<HTMLElement>('[data-space]').forEach((section) => {
    const key = section.dataset.space!
    if (CARD_LISTS.has(key)) markRow(section)
    positioned(section)
    const bar = doc.createElement('div')
    bar.className = 'st-tools'
    const kind = ADD_IN[key]
    if (kind) bar.appendChild(button(`+ Add ${KINDS[kind].one}`, 'add', kind, 'st-add'))
    if (canMove && !PINNED.has(key)) {
      bar.appendChild(button('↑', 'up', key, '', 'Move this section up'))
      bar.appendChild(button('↓', 'down', key, '', 'Move this section down'))
    }
    bar.appendChild(button(FLAG_SECTIONS.includes(key) ? 'Spacing and flags' : 'Spacing', 'space', key))
    // First, so it never counts as "the thing after the heading".
    section.prepend(bar)

    section.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
      const found = a.getAttribute('href')!.match(CARD_LINK)
      if (!found) return
      const card = a.closest<HTMLElement>('article, li') ?? a
      if (!section.contains(card) || card.querySelector(':scope > .st-card-tools') || card.offsetHeight < 140 || card.offsetWidth < 160) return
      const sortable = Boolean(card.closest('[data-card]'))
      const hideable = found[1] !== 'destinations'
      if (!sortable && !hideable) return
      positioned(card)
      const tools = doc.createElement('div')
      tools.className = 'st-card-tools'
      if (sortable) {
        tools.appendChild(button('⠿ Move', 'drag', found[2], 'st-drag', 'Drag to move this card'))
        // Dragging along a sideways row is hopeless with a finger: arrows instead.
        const row = card.closest<HTMLElement>('[data-cardlist]')?.dataset.cardlist ?? section.dataset.space
        tools.appendChild(button('‹', 'step', `${row}|${found[2]}|-1`, 'st-step', 'Move this card earlier'))
        tools.appendChild(button('›', 'step', `${row}|${found[2]}|1`, 'st-step', 'Move this card later'))
      }
      if (hideable) tools.appendChild(button('Hide', 'hide', `${found[1] === 'trips' ? 'trips' : 'posts'}/${found[2]}`))
      card.appendChild(tools)
    })
  })
}

export const TOOL_CSS = `
.st-tools{position:absolute;top:12px;right:14px;z-index:30;display:flex;gap:6px}
[data-space]:first-of-type > .st-tools{top:92px}
.st-tools button,.st-card-tools button{height:32px;padding:0 14px;border:1px solid rgb(20 22 10 / .12);border-radius:99px;background:rgb(255 255 255 / .96);color:#1c1a18;font:600 12.5px/1 system-ui,sans-serif;box-shadow:0 4px 16px rgb(20 22 10 / .18);cursor:pointer;transition:opacity .16s,transform .16s}
.st-tools button:active,.st-card-tools button:active{transform:scale(.97)}
.st-tools button.st-add{background:#4f6814;border-color:#4f6814;color:#fff}
.st-tools button:not(.st-add),.st-card-tools button{opacity:0}
[data-space]:hover > .st-tools button,.st-card-tools:focus-within button,*:hover > .st-card-tools button,.st-tools button:focus-visible{opacity:1}
.st-card-tools{position:absolute;top:10px;right:10px;z-index:10;display:flex;gap:6px}
.st-card-tools button.st-drag{cursor:grab;touch-action:none}
.st-card-tools button.st-step{display:none;min-width:40px;padding:0;font-size:20px}
[data-card].st-dragging{opacity:.55;outline:3px dashed #8f87ff;outline-offset:2px}
.st-moving,.st-moving *{cursor:grabbing !important;user-select:none !important}
.st-cam{display:none}
html[data-touch]:not([data-touch=""]) .st-cam{display:block;position:absolute;right:12px;bottom:12px;z-index:30;height:38px;padding:0 16px;border:0;border-radius:99px;background:rgb(20 18 16 / .72);color:#fff;font:600 13px/1 system-ui,sans-serif;backdrop-filter:blur(8px)}
html[data-touch] .hero-stage > .st-cam{top:88px;bottom:auto}
html[data-touch="arrange"] .hero-stage > .st-cam{top:138px}
@media (hover:none),(max-width:767px){.st-tools button,.st-card-tools button{opacity:1 !important;height:38px}
.st-card-tools button.st-step{display:block}
.st-card-tools button.st-drag,.st-tools button[data-tool="up"],.st-tools button[data-tool="down"]{display:none}
html[data-touch="edit"] .st-tools,html[data-touch="edit"] .st-card-tools{display:none}
html[data-touch="edit"] [data-edit]{box-shadow:none;text-decoration:underline dashed rgb(143 135 255 / .9);text-decoration-thickness:1.5px;text-underline-offset:5px}}
`
