'use client'

import { useTheme } from '@payloadcms/ui'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, HelpCircle, ImageUp, Images, Move, Moon, MoreHorizontal, Plus, Sun, Undo2, Monitor, Smartphone, Layers, X } from 'lucide-react'
import { AddCard } from './AddCard'
import { Framer, type Box } from './Framer'
import { PagePicker } from './PagePicker'
import { desktopFrame, frameVars, phoneFrame, type Frame } from '@/lib/framing'
import { PhotoPicker } from './PhotoPicker'
import { ACCEPT, uploadPhoto, type Photo } from './photos'
import { api, send } from './api'
import { addTools, KINDS, movable, TOOL_CSS, type Kind } from './frameTools'
import { arrangeByKey, cleanLayout, mergeOrder } from '@/lib/layout'
import { cleanSpacing, GAP_TARGETS, MAX_SPACE, spacingCss, type Device, type Side, type Spacing } from '@/lib/spacing'

/**
 * The on-page editor. A page of the site is shown in a frame (same origin):
 *   data-edit    text that can be rewritten (settings.*, copy.page.key, doc.collection.id.field)
 *   data-photo   a photo that can be reframed or replaced
 *   data-space   a section whose spacing can be changed
 * Nothing is saved until "Publish", which writes through Payload's own API with
 * the signed-in user's permissions.
 */

type Flag = 'prayerFlagsHomeHero' | 'prayerFlagsBands'
type Changes = {
  text: Record<string, string>
  photo: Record<string, Photo>
  /** "photo id|d" or "|p": how computers and phones each frame it. Null: a phone follows the computer. */
  frame: Record<string, Frame | null>
  flags: Partial<Record<Flag, boolean>>
  /** "section|device|side" → pixels, or null to go back to the design's own. */
  space: Record<string, number | null>
  /** Page → its movable sections, top to bottom. */
  sections: Record<string, string[]>
  /** Row of cards (its section) → the cards' web names, in order. */
  cards: Record<string, string[]>
}
type Page = { label: string; path: string }
type Section = { key: string; label: string }

const none: Changes = { text: {}, photo: {}, frame: {}, flags: {}, space: {}, sections: {}, cards: {} }

/** "home.trips" → "home". */
const pageOf = (key: string) => key.split('.')[0]
const same = (a: string[], b: string[]) => a.join() === b.join()
/** `order` applied to what is on this page; anything it doesn't name keeps its turn at the end. */
const complete = (order: string[], present: string[]) => [...order.filter((k) => present.includes(k)), ...present.filter((k) => !order.includes(k))]
const cardOrder = (row: Element) => [...row.children].flatMap((c) => (c as HTMLElement).dataset.card ?? [])
const sectionOrder = (doc: Document) => movable(doc).map((el) => el.dataset.space!)

/** Put elements into the given order, using the places they already take up. */
const rearrange = (els: HTMLElement[], order: string[], keyOf: (el: HTMLElement) => string) => {
  if (same(els.map(keyOf), order)) return
  const byKey = new Map(els.map((el) => [keyOf(el), el]))
  const marks = els.map((el) => {
    const mark = el.ownerDocument.createComment('')
    el.replaceWith(mark)
    return mark
  })
  order.forEach((key, i) => marks[i].replaceWith(byKey.get(key)!))
}
const PAGES: Page[] = [
  { label: 'Home', path: '/' },
  { label: 'Journal', path: '/journal' },
  { label: 'Trips', path: '/trips' },
  { label: 'Destinations', path: '/destinations' },
  { label: 'About', path: '/about' },
  { label: 'Work with me', path: '/work-with-me' },
]
const DOC_PAGES = [
  { group: 'Trip pages', collection: 'trips', base: '/trips', name: 'title' },
  { group: 'Story pages', collection: 'posts', base: '/journal', name: 'title' },
  { group: 'Place pages', collection: 'destinations', base: '/destinations', name: 'name' },
] as const
/** Sections shared by every page of a kind. */
const SHARED: Record<string, string> = { trip: 'every trip page', story: 'every story page', place: 'every place page', site: 'every page' }
const clamp = (n: number) => Math.round(Math.max(0, Math.min(100, n)))
/** How many pixels of photo hang outside its frame, sideways and up-down. */
const spare = (box: { width: number; height: number }, photo: Photo, zoom: number) => {
  const w = photo.width || 4
  const h = photo.height || 3
  const fit = Math.max(box.width / w, box.height / h) * zoom
  return { x: Math.max(0, w * fit - box.width), y: Math.max(0, h * fit - box.height) }
}
const paint = (img: HTMLImageElement, d: Frame, p: Frame) => {
  img.style.objectPosition = ''
  img.style.transform = ''
  img.style.transformOrigin = ''
  for (const [name, value] of Object.entries(frameVars(d, p))) img.style.setProperty(name, value)
  img.classList.add('framed')
  img.classList.toggle('framed-zoom', d.z > 1 || p.z > 1)
}
const fieldName = (id: string) =>
  id
    .split('.')
    .pop()!
    .replace(/([A-Z])/g, ' $1')
    .replace(/(\d)/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase())
const photoName = (slot: string) =>
  slot === 'settings.portrait' || slot === 'portrait' ? 'Small photo of you' : slot === 'settings.signoffImage' ? 'Sign-off photo' : 'Cover photo'

/** Saved spacing with the unpublished changes laid over it. */
const mergeSpacing = (saved: unknown, pending: Changes['space']): Spacing => {
  const out = cleanSpacing(saved)
  for (const [id, value] of Object.entries(pending)) {
    const [key, d, side] = id.split('|') as [string, Device, Side]
    if (value === null) delete out[key]?.[d]?.[side]
    else ((out[key] ??= {})[d] ??= {})[side] = value
  }
  return out
}

/** Pages that can be opened in the editor. */
const EDITABLE = /^\/((trips|journal|destinations)(\/[a-z0-9-]+)?|about|work-with-me)?$/

const FRAME_CSS = `
[data-edit]{cursor:text;border-radius:3px;transition:box-shadow .16s}
[data-edit]:hover{box-shadow:0 0 0 2px rgb(143 135 255 / .6)}
[data-edit]:focus{outline:2px solid #8f87ff;outline-offset:3px}
[data-photo]{cursor:grab}
.st-picked{outline:2px dashed #8f87ff;outline-offset:-2px}
.st-off{display:none !important}
.st-guide{position:absolute;left:0;right:0;z-index:2000;pointer-events:none;background:repeating-linear-gradient(45deg,rgb(236 72 153 / .2) 0 6px,rgb(236 72 153 / .09) 6px 12px)}
.st-guide button{pointer-events:auto;position:absolute;left:50%;transform:translate(-50%,-50%);min-width:64px;height:24px;border:0;border-radius:99px;background:#db2777;color:#fff;font:600 12px/24px system-ui,sans-serif;cursor:ns-resize;touch-action:none;box-shadow:0 2px 10px rgb(0 0 0/.35)}
`

export function Editor({ start }: { start: string }) {
  const { theme, setTheme } = useTheme()
  const frameRef = useRef<HTMLIFrameElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop')
  const [size, setSize] = useState({ w: 1000, h: 700 })
  /** Editing on a phone: the page fills the screen and the tools sit under the thumb. */
  const [narrow, setNarrow] = useState(false)
  /** On a phone the page stays clean until you ask to move things around. */
  const [arrange, setArrange] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(max-width: 760px)')
    const read = () => {
      setNarrow(query.matches)
      if (query.matches) setDevice('phone')
    }
    const first = window.setTimeout(read, 0)
    query.addEventListener('change', read)
    return () => {
      window.clearTimeout(first)
      query.removeEventListener('change', read)
    }
  }, [])
  const [ready, setReady] = useState(0)
  const [path, setPath] = useState(start)
  /** The list of this page's photos and sections. */
  const [menu, setMenu] = useState(false)
  const [adding, setAdding] = useState<Kind | null>(null)
  const [hidden, setHidden] = useState<{ kind: Kind; id: number; title: string }[]>([])
  const [undoNote, setUndoNote] = useState<(() => void) | null>(null)
  const pendingHash = useRef('')
  const [docPages, setDocPages] = useState<{ group: string; pages: Page[] }[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [photos, setPhotos] = useState<string[]>([])
  const [section, setSection] = useState('')
  const [loaded, setLoaded] = useState<Record<string, Photo | null>>({})
  /** Frames showing another frame's photo until they get one of their own. */
  const [fallbacks, setFallbacks] = useState<Record<string, string>>({})
  const [metrics, setMetrics] = useState<{ t: number; b: number; g: number | null } | null>(null)
  const [field, setField] = useState<string | null>(null)
  const [slot, setSlot] = useState<string | null>(null)
  const [card, setCard] = useState<{ label: string; href: string } | null>(null)
  const [changes, setChanges] = useState<Changes>(none)
  const [history, setHistory] = useState<Changes[]>([])
  const [settings, setSettings] = useState<Record<string, unknown> | null>(null)
  /** The photo library: choosing for a frame on the page, or just looking. */
  const [picker, setPicker] = useState<{ slot: string | null } | null>(null)
  /** The "+ New" menu and the help card. */
  const [pop, setPop] = useState<'new' | 'help' | 'more' | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [leaving, setLeaving] = useState(false)
  /** The order as it was loaded, for the same reason as the wording below. */
  const [loadedOrder, setStart] = useState<{ sections: string[]; cards: Record<string, string[]> }>({ sections: [], cards: {} })
  const startOrder = useRef(loadedOrder)
  useEffect(() => {
    startOrder.current = loadedOrder
  }, [loadedOrder])
  /** The page's wording as it was loaded, to tell real changes from none. */
  const [original, setOriginal] = useState<Record<string, string>>({})
  const live = useRef(changes)
  useEffect(() => {
    live.current = changes
  }, [changes])

  const count = Object.values(changes).reduce((n, group) => n + Object.keys(group).length, 0)
  const spaceDevice: Device = device === 'phone' ? 'p' : 'd'

  const say = useCallback((message: string, undoIt?: () => void) => {
    setNote(message)
    setUndoNote(() => undoIt ?? null)
    window.setTimeout(
      () =>
        setNote((n) => {
          if (n !== message) return n
          setUndoNote(null)
          return ''
        }),
      undoIt ? 9000 : 4200,
    )
  }, [])

  // Lets the public site offer "Edit this page" in this browser.
  useEffect(() => {
    try {
      localStorage.setItem('studio-owner', '1')
    } catch {}
  }, [])

  /** Record a change, remembering the state before it for Undo. */
  const change = useCallback((next: (c: Changes) => Changes) => {
    // Take the snapshot now: React may run the updater after `live` has moved on.
    const previous = live.current
    setHistory((h) => [...h.slice(-49), previous])
    live.current = next(previous)
    setChanges(live.current)
  }, [])

  const loadSettings = useCallback(async () => {
    const next = await api('/api/globals/settings?depth=1')
    setSettings(next)
    return next as Record<string, unknown>
  }, [])
  useEffect(() => {
    api('/api/globals/settings?depth=1')
      .then(setSettings)
      .catch((e) => say(e.message))
  }, [say])

  // Every trip, story and place has its own page to edit.
  const refreshLists = useCallback(async () => {
    const pages = await Promise.all(
      DOC_PAGES.map(async (p) => {
        const r = await api(`/api/${p.collection}?limit=50&depth=0&sort=-updatedAt${p.collection === 'destinations' ? '&where[hidden][not_equals]=true' : '&where[_status][equals]=published'}`)
        return { group: p.group, pages: (r.docs as Record<string, string>[]).filter((d) => d.slug).map((d) => ({ label: d[p.name], path: `${p.base}/${d.slug}` })) }
      }),
    )
    const off = await Promise.all(
      (['trips', 'posts'] as const).map(async (kind) => {
        const r = await api(`/api/${kind}?limit=30&depth=0&sort=-updatedAt&where[_status][equals]=draft`)
        return (r.docs as { id: number; title?: string }[]).map((d) => ({ kind, id: d.id, title: d.title || 'Untitled' }))
      }),
    )
    setDocPages(pages)
    setHidden(off.flat())
  }, [])
  useEffect(() => {
    const first = window.setTimeout(() => refreshLists().catch((e) => say(e.message)), 0)
    return () => window.clearTimeout(first)
  }, [refreshLists, say])

  /** A photo picked for this frame, or for the frame it is borrowing from, and not yet published. */
  const pickedFor = useCallback(
    (s: string): Photo | undefined => changes.photo[s] ?? (loaded[s] ? undefined : changes.photo[fallbacks[s]]),
    [changes.photo, loaded, fallbacks],
  )
  const photoIn = useCallback((s: string): Photo | null => pickedFor(s) ?? loaded[s] ?? loaded[fallbacks[s]] ?? null, [pickedFor, loaded, fallbacks])
  const framesOf = useCallback(
    (m: Photo | null): { d: Frame; p: Frame } => {
      const d = (m && changes.frame[`${m.id}|d`]) || desktopFrame(m ?? {})
      // Until a phone has its own framing, it follows the computer's.
      const own = m ? changes.frame[`${m.id}|p`] : undefined
      return { d, p: own === undefined ? phoneFrame(m ?? {}, d) : (own ?? d) }
    },
    [changes.frame],
  )
  const frameOf = useCallback((m: Photo | null): Frame => framesOf(m)[spaceDevice], [framesOf, spaceDevice])

  // Keep the newest helpers reachable from listeners attached inside the frame.
  const tools = useRef({ photoIn, frameOf, framesOf, change, path, loadSettings, device: spaceDevice, follow: (href: string) => void href, tool: (name: string, arg: string) => void [name, arg], drop: (to: string, file: File) => void [to, file], keys: (ev: KeyboardEvent) => void ev })
  useEffect(() => {
    Object.assign(tools.current, { photoIn, frameOf, framesOf, change, path, loadSettings, device: spaceDevice })
  }, [photoIn, frameOf, framesOf, change, path, loadSettings, spaceDevice])

  /* ---------- wire up the page inside the frame ---------- */
  const wire = useCallback(() => {
    const doc = frameRef.current?.contentDocument
    // Once per loaded page.
    if (!doc?.body || decodeURIComponent(doc.location.pathname + doc.location.search) !== decodeURIComponent(tools.current.path) || doc.documentElement.dataset.studio) return
    doc.documentElement.dataset.studio = 'on'
    const style = doc.createElement('style')
    style.textContent = FRAME_CSS + TOOL_CSS
    doc.head.appendChild(style)
    const start: Record<string, string> = {}
    const touch = window.matchMedia('(max-width: 760px)').matches
    doc.documentElement.dataset.touch = touch ? 'edit' : ''
    doc.querySelectorAll<HTMLElement>('[data-edit]').forEach((el) => {
      const id = el.dataset.edit!
      const long = el.dataset.long
      start[id] = long ?? el.textContent ?? ''
      if (long !== undefined || touch) {
        el.tabIndex = 0
        return
      }
      el.contentEditable = 'plaintext-only'
      el.spellcheck = true
      let before: Changes | null = null
      el.addEventListener('focus', () => (before = live.current))
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          el.blur()
        }
      })
      el.addEventListener('input', () => {
        // One undo step per visit to a piece of text.
        if (before) {
          const snapshot = before
          before = null
          setHistory((h) => [...h.slice(-49), snapshot])
        }
        const value = el.textContent ?? ''
        const text = { ...live.current.text, [id]: value }
        if (value === start[id]) delete text[id]
        live.current = { ...live.current, text }
        setChanges(live.current)
      })
    })

    addTools(doc)
    const rows = Object.fromEntries([...doc.querySelectorAll<HTMLElement>('[data-cardlist]')].map((row) => [row.dataset.cardlist!, cardOrder(row)]))
    setStart({ sections: sectionOrder(doc), cards: rows })

    // Drag a card by its handle to a new place in its row.
    doc.addEventListener('pointerdown', (e) => {
      const handle = (e.target as HTMLElement).closest('[data-tool="drag"]')
      const item = handle?.closest<HTMLElement>('[data-card]')
      const row = item?.parentElement
      if (!item || !row?.dataset.cardlist) return
      e.preventDefault()
      const key = row.dataset.cardlist
      item.classList.add('st-dragging')
      doc.documentElement.classList.add('st-moving')
      const move = (m: PointerEvent) => {
        const over = doc.elementsFromPoint(m.clientX, m.clientY).map((el) => el.closest<HTMLElement>('[data-card]')).find((el) => el && el !== item && el.parentElement === row)
        if (!over) return
        const all = [...row.children]
        if (all.indexOf(item) < all.indexOf(over)) over.after(item)
        else over.before(item)
      }
      const up = () => {
        doc.removeEventListener('pointermove', move)
        doc.removeEventListener('pointerup', up)
        doc.removeEventListener('pointercancel', up)
        item.classList.remove('st-dragging')
        doc.documentElement.classList.remove('st-moving')
        const order = cardOrder(row)
        const pending = live.current.cards[key]
        if (same(order, pending ?? rows[key])) return
        tools.current.change((c) => {
          const cards = { ...c.cards, [key]: order }
          if (same(order, rows[key])) delete cards[key]
          return { ...c, cards }
        })
      }
      doc.addEventListener('pointermove', move)
      doc.addEventListener('pointerup', up)
      doc.addEventListener('pointercancel', up)
    })
    const close = () => {
      setPop(null)
      setSection('')
      setField(null)
      setSlot(null)
      setCard(null)
      setMenu(false)
    }
    doc.addEventListener(
      'click',
      (e) => {
        const target = e.target as HTMLElement
        const tool = target.closest<HTMLElement>('[data-tool]')
        if (tool) {
          e.preventDefault()
          e.stopPropagation()
          tools.current.tool(tool.dataset.tool!, tool.dataset.arg!)
          return
        }
        // The spacing handles belong to the section already selected.
        if (target.closest('.st-guide')) return
        const ed = target.closest<HTMLElement>('[data-edit]')
        const link = target.closest<HTMLAnchorElement>('a[href]')
        if (link) {
          e.preventDefault()
          e.stopPropagation()
        }
        // Nothing in the editor books, subscribes or sends.
        if (target.closest('form button')) e.preventDefault()
        if (ed) {
          // Short words are typed straight onto the page; only long ones need the panel.
          close()
          if (ed.dataset.long !== undefined || touch) {
            setField(ed.dataset.edit!)
            // Keep the words in view below the box you type in.
            if (touch) window.setTimeout(() => doc.documentElement.scrollTo({ top: Math.max(0, ed.getBoundingClientRect().top + doc.documentElement.scrollTop - 300), behavior: 'smooth' }), 60)
          }
          return
        }
        if (link) return tools.current.follow(link.getAttribute('href')!)
        // Menus, day cards, the map and sliders behave as they do for visitors.
        if (target.closest('button, input, select, textarea, label, summary, li[data-idx], .leaflet-container')) return
        close()
        const photo = target.closest<HTMLElement>('[data-photo]') ?? target.closest('.hero-stage, [data-photo-behind]')?.querySelector<HTMLElement>('[data-photo]')
        if (photo) setSlot(photo.dataset.photo!)
      },
      true,
    )
    // On the window, so it runs before the page's own form handling.
    doc.defaultView!.addEventListener(
      'submit',
      (e) => {
        e.preventDefault()
        e.stopPropagation()
      },
      true,
    )

    // Drag a photo to choose which part of it stays in view.
    doc.addEventListener('pointerdown', (e) => {
      // A finger on a photo is scrolling the page, not reframing it.
      if (e.pointerType === 'touch') return
      const target = e.target as HTMLElement
      if (target.closest('[data-edit], a, button, input, select, textarea, label, li[data-idx], .st-guide, .leaflet-container')) return
      const holder = target.closest<HTMLElement>('[data-photo]') ?? target.closest('.hero-stage, [data-photo-behind]')?.querySelector<HTMLElement>('[data-photo]')
      const s = holder?.dataset.photo
      const media = s ? tools.current.photoIn(s) : null
      const img = holder?.querySelector('img')
      if (!holder || !media || !img) return
      e.preventDefault()
      const box = { width: holder.offsetWidth, height: holder.offsetHeight }
      const from = tools.current.frameOf(media)
      const room = spare(box, media, from.z)
      let to = from
      const move = (m: PointerEvent) => {
        to = {
          x: room.x > 1 ? clamp(from.x - ((m.clientX - e.clientX) / room.x) * 100) : from.x,
          y: room.y > 1 ? clamp(from.y - ((m.clientY - e.clientY) / room.y) * 100) : from.y,
          z: from.z,
        }
        const both = tools.current.framesOf(media)
        if (tools.current.device === 'd') paint(img, to, both.p)
        else paint(img, both.d, to)
      }
      const up = () => {
        doc.removeEventListener('pointermove', move)
        doc.removeEventListener('pointerup', up)
        if (to.x !== from.x || to.y !== from.y) tools.current.change((c) => ({ ...c, frame: { ...c.frame, [`${media.id}|${tools.current.device}`]: to } }))
      }
      doc.addEventListener('pointermove', move)
      doc.addEventListener('pointerup', up)
    })
    doc.addEventListener('dragstart', (e) => e.preventDefault())

    // Drop a photo from the computer onto a picture to replace it.
    const under = (e: DragEvent) => {
      const target = e.target as HTMLElement
      return target.closest<HTMLElement>('[data-photo]') ?? target.closest('.hero-stage, [data-photo-behind]')?.querySelector<HTMLElement>('[data-photo]') ?? null
    }
    let lit: HTMLElement | null = null
    const light = (el: HTMLElement | null) => {
      lit?.classList.remove('st-picked')
      lit = el
      lit?.classList.add('st-picked')
    }
    doc.addEventListener('dragover', (e) => {
      if (!e.dataTransfer?.types.includes('Files')) return
      // Always taken, so a missed drop can't replace the page with the file.
      e.preventDefault()
      light(under(e))
    })
    doc.addEventListener('drop', (e) => {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      const to = under(e)?.dataset.photo
      const file = e.dataTransfer.files[0]
      light(null)
      if (to && file) tools.current.drop(to, file)
    })
    doc.addEventListener('keydown', (e) => tools.current.keys(e))

    setOriginal(start)
    setPhotos([...new Set([...doc.querySelectorAll<HTMLElement>('[data-photo]')].map((el) => el.dataset.photo!))])
    setSections([...doc.querySelectorAll<HTMLElement>('[data-space]')].map((el) => ({ key: el.dataset.space!, label: el.dataset.section! })))
    // Look up the photo behind each frame, so it can be reframed or swapped back.
    const borrow: Record<string, string> = {}
    doc.querySelectorAll<HTMLElement>('[data-photo][data-fallback]').forEach((el) => (borrow[el.dataset.photo!] = el.dataset.fallback!))
    const slots = [...new Set([...[...doc.querySelectorAll<HTMLElement>('[data-photo]')].map((el) => el.dataset.photo!), ...Object.values(borrow)])]
    void Promise.all(
      slots.map(async (s) => {
        const [kind, collection, id, field] = s.split('.')
        try {
          const source = kind === 'doc' ? await api(`/api/${collection}/${id}?depth=1`) : await tools.current.loadSettings()
          const value = source[kind === 'doc' ? field : (collection ?? kind)]
          return [s, value && typeof value === 'object' ? (value as Photo) : null] as const
        } catch {
          return [s, null] as const
        }
      }),
    ).then((entries) => {
      setFallbacks(borrow)
      setLoaded(Object.fromEntries(entries))
    })
    const anchor = pendingHash.current && doc.getElementById(pendingHash.current)
    pendingHash.current = ''
    if (anchor) anchor.scrollIntoView({ behavior: 'smooth' })
    setReady((n) => n + 1)
  }, [])

  // Wait for the framed page to finish loading and settle before touching it.
  const onLoad = useCallback(() => window.setTimeout(wire, 700), [wire])
  // The frame can finish loading before this screen starts listening.
  useEffect(() => {
    if (frameRef.current?.contentDocument?.readyState === 'complete') onLoad()
  }, [onLoad])

  /* ---------- reflect pending changes and theme in the frame ---------- */
  useEffect(() => {
    const doc = frameRef.current?.contentDocument
    if (!doc?.body || !ready) return
    doc.documentElement.setAttribute('data-theme', theme)
    doc.querySelectorAll<HTMLElement>('[data-edit]').forEach((el) => {
      const id = el.dataset.edit!
      const value = changes.text[id] ?? original[id]
      if (el.dataset.long !== undefined) {
        const p = el.querySelector('p')
        if (p && (changes.text[id] !== undefined || el.dataset.touched)) {
          p.textContent = value
          el.dataset.touched = '1'
        }
      } else if (el !== doc.activeElement && el.textContent !== value) el.textContent = value
    })
    const slots = new Set([...doc.querySelectorAll<HTMLElement>('[data-photo]')].map((el) => el.dataset.photo!))
    slots.forEach((s) => {
      const media = photoIn(s)
      doc.querySelectorAll<HTMLElement>(`[data-photo="${s}"]`).forEach((holder) => {
        const url = pickedFor(s)?.sizes?.hero?.url ?? pickedFor(s)?.url
        const added = holder.querySelector<HTMLImageElement>('img[data-added]')
        if (!url) added?.remove()
        else if (!holder.querySelector('img')) {
          const img = doc.createElement('img')
          img.dataset.added = ''
          img.alt = ''
          img.src = url
          img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'
          holder.appendChild(img)
        }
      })
      doc.querySelectorAll<HTMLImageElement>(`[data-photo="${s}"] img`).forEach((img) => {
        img.dataset.src ??= img.getAttribute('src') ?? ''
        img.dataset.srcset ??= img.getAttribute('srcset') ?? ''
        const url = pickedFor(s) ? (media?.sizes?.hero?.url ?? media?.url) : null
        if (url) {
          img.removeAttribute('srcset')
          if (img.getAttribute('src') !== url) img.setAttribute('src', url)
        } else if (img.getAttribute('src') !== img.dataset.src) {
          img.setAttribute('src', img.dataset.src)
          if (img.dataset.srcset) img.setAttribute('srcset', img.dataset.srcset)
        }
        if (media) paint(img, framesOf(media).d, framesOf(media).p)
      })
    })
    doc.querySelectorAll<HTMLElement>('[data-flags]').forEach((el) => {
      const key = el.dataset.flags === 'hero' ? 'prayerFlagsHomeHero' : 'prayerFlagsBands'
      el.classList.toggle('st-off', changes.flags[key] === false)
    })
    if (loadedOrder.sections.length > 1) {
      const page = pageOf(loadedOrder.sections[0])
      rearrange(movable(doc), complete(changes.sections[page] ?? loadedOrder.sections, loadedOrder.sections), (el) => el.dataset.space!)
    }
    doc.querySelectorAll<HTMLElement>('[data-cardlist]').forEach((row) => {
      const key = row.dataset.cardlist!
      const before = loadedOrder.cards[key]
      if (before) rearrange([...row.querySelectorAll<HTMLElement>(':scope > [data-card]')], complete(changes.cards[key] ?? before, before), (el) => el.dataset.card!)
    })
    const style = doc.getElementById('site-spacing')
    if (style && settings) style.textContent = spacingCss(mergeSpacing(settings.spacing, changes.space))
    doc.documentElement.setAttribute('data-touch', narrow ? (arrange ? 'arrange' : 'edit') : '')
  }, [changes, theme, ready, photoIn, pickedFor, framesOf, original, settings, loadedOrder, narrow, arrange])

  /* ---------- spacing: read the selected section and draw its handles ---------- */
  const setSpace = useCallback(
    (side: Side, value: number | null) => {
      const id = `${section}|${spaceDevice}|${side}`
      change((c) => {
        const space = { ...c.space, [id]: value === null ? null : Math.round(Math.max(0, Math.min(MAX_SPACE, value))) }
        const saved = cleanSpacing(settings?.spacing)[section]?.[spaceDevice]?.[side]
        if (space[id] === (saved ?? null)) delete space[id]
        return { ...c, space }
      })
    },
    [section, spaceDevice, change, settings],
  )

  useEffect(() => {
    const doc = frameRef.current?.contentDocument
    const win = frameRef.current?.contentWindow
    if (!doc?.body || !win || !ready) return
    doc.querySelectorAll('.st-guide').forEach((g) => g.remove())
    const el = section ? doc.querySelector<HTMLElement>(`[data-space="${section}"]`) : null
    const guides = (['t', 'b'] as const).map((side) => {
      const band = doc.createElement('div')
      band.className = 'st-guide'
      const handle = doc.createElement('button')
      handle.type = 'button'
      handle.title = side === 't' ? 'Drag to change the space above' : 'Drag to change the space below'
      band.appendChild(handle)
      if (el) doc.body.appendChild(band)
      handle.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        e.stopPropagation()
        const from = parseFloat(win.getComputedStyle(el!)[side === 't' ? 'paddingTop' : 'paddingBottom'])
        const startY = e.screenY
        const scale = frameRef.current!.getBoundingClientRect().width / win.innerWidth
        const before = live.current
        handle.setPointerCapture(e.pointerId)
        const move = (m: PointerEvent) => {
          const value = Math.round(Math.max(0, Math.min(MAX_SPACE, from + (m.screenY - startY) / scale)) / 4) * 4
          const next = { ...before, space: { ...before.space, [`${el!.dataset.space}|${tools.current.device}|${side}`]: value } }
          live.current = next
          setChanges(next)
        }
        const up = () => {
          handle.removeEventListener('pointermove', move)
          handle.removeEventListener('pointerup', up)
          if (live.current !== before) setHistory((h) => [...h.slice(-49), before])
        }
        handle.addEventListener('pointermove', move)
        handle.addEventListener('pointerup', up)
      })
      return { side, band, handle }
    })

    let frame = 0
    const place = () => {
      if (!el) return setMetrics(null)
      const style = win.getComputedStyle(el)
      const box = el.getBoundingClientRect()
      const gapEl = el.querySelector(GAP_TARGETS)
      const next = { t: Math.round(parseFloat(style.paddingTop)), b: Math.round(parseFloat(style.paddingBottom)), g: gapEl ? Math.round(parseFloat(win.getComputedStyle(gapEl).marginTop)) : null }
      for (const { side, band, handle } of guides) {
        const height = next[side]
        const top = box.top + win.scrollY + (side === 't' ? 0 : box.height - height)
        band.style.top = `${top}px`
        band.style.height = `${height}px`
        handle.style.top = side === 't' ? '100%' : '0'
        handle.textContent = `${height}`
      }
      setMetrics((m) => (m && m.t === next.t && m.b === next.b && m.g === next.g ? m : next))
    }
    // Follow along while fonts, images and the frame size settle.
    const tick = () => {
      place()
      frame = window.setTimeout(tick, 250)
    }
    frame = window.setTimeout(tick, 0)
    return () => {
      window.clearTimeout(frame)
      // Keep a handle that is being dragged alive until the drag ends.
    }
  }, [section, ready, settings])

  // Re-position straight away when a value changes.
  useEffect(() => {
    const win = frameRef.current?.contentWindow
    const doc = frameRef.current?.contentDocument
    const el = section ? doc?.querySelector<HTMLElement>(`[data-space="${section}"]`) : null
    if (!win || !doc || !el) return
    const style = win.getComputedStyle(el)
    const box = el.getBoundingClientRect()
    doc.querySelectorAll<HTMLElement>('.st-guide').forEach((band, i) => {
      const height = Math.round(parseFloat(i ? style.paddingBottom : style.paddingTop))
      band.style.top = `${box.top + win.scrollY + (i ? box.height - height : 0)}px`
      band.style.height = `${height}px`
      band.querySelector('button')!.textContent = `${height}`
    })
  }, [changes, device, section])

  /* ---------- size the frame to the canvas ---------- */
  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    const watch = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  // The preview has the shape of a real screen: your own window on desktop, a
  // typical phone otherwise. A different shape would crop photos differently
  // from the live site.
  const [screen, setScreen] = useState({ w: 1440, h: 900 })
  useEffect(() => {
    const read = () => setScreen({ w: Math.max(1024, window.innerWidth), h: window.innerHeight })
    const first = window.setTimeout(read, 0)
    window.addEventListener('resize', read)
    return () => {
      window.clearTimeout(first)
      window.removeEventListener('resize', read)
    }
  }, [])
  const frame = useMemo(() => {
    if (device === 'desktop') return { w: screen.w, h: screen.h, scale: Math.min(1, size.w / screen.w) }
    // On a phone the preview is simply the screen.
    if (narrow) return { w: size.w, h: size.h, scale: 1 }
    return { w: 390, h: 844, scale: Math.max(0.1, Math.min(1, (size.w - 28) / 390, (size.h - 92) / 844)) }
  }, [device, size, screen, narrow])
  useEffect(() => {
    if (!count) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [count])

  const undo = useCallback(() => {
    const previous = history[history.length - 1]
    if (!previous) return
    ;(frameRef.current?.contentDocument?.activeElement as HTMLElement | null)?.blur?.()
    live.current = previous
    setChanges(previous)
    setHistory((h) => h.slice(0, -1))
  }, [history])

  const placePhoto = useCallback((to: string, photo: Photo) => change((c) => ({ ...c, photo: { ...c.photo, [to]: photo } })), [change])
  /** A file dropped straight onto a photo on the page. */
  const dropPhoto = async (to: string, file: File) => {
    setBusy(true)
    say('Uploading your photo…')
    try {
      placePhoto(to, await uploadPhoto(file))
      setSlot(to)
      say('Photo added. Press Publish to put it on your site.')
    } catch (e) {
      say((e as Error).message)
    }
    setBusy(false)
  }

  /** Draw the page again from what is saved. Unpublished changes are laid back on top. */
  const reload = () => {
    setReady(0)
    setLoaded({})
    frameRef.current?.contentWindow?.location.reload()
  }

  /** Photos deleted in the library: drop them from anything unpublished, then draw the page again. */
  const forgetPhotos = (ids: number[]) => {
    const clean = (c: Changes): Changes => ({
      ...c,
      photo: Object.fromEntries(Object.entries(c.photo).filter(([, p]) => !ids.includes(p.id))),
      frame: Object.fromEntries(Object.entries(c.frame).filter(([k]) => !ids.includes(Number(k.split('|')[0])))),
    })
    live.current = clean(live.current)
    setChanges(live.current)
    setHistory((h) => h.map(clean))
    reload()
  }

  const publish = async () => {
    setBusy(true)
    const todo = live.current
    try {
      const settingsData: Record<string, unknown> = { ...todo.flags }
      const copy: Record<string, Record<string, string>> = {}
      const docs: Record<string, Record<string, unknown>> = {}
      for (const [id, value] of Object.entries(todo.text)) {
        const [kind, a, b, c] = id.split('.')
        if (kind === 'settings') settingsData[a] = value.trim()
        else if (kind === 'copy') (copy[a] ??= {})[b] = value.trim()
        else (docs[`${a}/${b}`] ??= {})[c] = value.trim()
      }
      for (const [s, photo] of Object.entries(todo.photo)) {
        const [kind, a, b, c] = s.split('.')
        if (kind === 'doc') (docs[`${a}/${b}`] ??= {})[c] = photo.id
        else settingsData[a ?? kind] = photo.id
      }
      // Never publish someone's half-finished draft by accident: check before writing anything.
      for (const key of Object.keys(docs)) {
        if (key.startsWith('destinations/')) continue
        const latest = await api(`/api/${key}?draft=true&depth=0`)
        if (latest._status === 'draft') throw new Error(`“${latest.title}” has unpublished draft changes. Publish or discard them in its form first.`)
      }
      const framed: Record<string, Record<string, number | null>> = {}
      for (const [key, f] of Object.entries(todo.frame)) {
        const [id, d] = key.split('|')
        Object.assign((framed[id] ??= {}), d === 'd' ? f && { focalX: f.x, focalY: f.y, zoom: f.z } : { phoneX: f?.x ?? null, phoneY: f?.y ?? null, phoneZoom: f?.z ?? null })
      }
      for (const [id, data] of Object.entries(framed)) await send(`/api/media/${id}`, data, 'PATCH')
      for (const [key, data] of Object.entries(docs)) await send(`/api/${key}`, data, 'PATCH')
      if (Object.keys(copy).length) await send('/api/globals/copy', copy)
      if (Object.keys(todo.space).length || Object.keys(todo.sections).length || Object.keys(todo.cards).length) {
        const latest = await api('/api/globals/settings?depth=0')
        if (Object.keys(todo.space).length) settingsData.spacing = mergeSpacing(latest.spacing, todo.space)
        if (Object.keys(todo.sections).length || Object.keys(todo.cards).length) {
          const layout = cleanLayout(latest.layout)
          for (const [page, order] of Object.entries(todo.sections)) layout.sections[page] = mergeOrder(layout.sections[page], order)
          Object.assign(layout.cards, todo.cards)
          settingsData.layout = layout
        }
      }
      if (Object.keys(settingsData).length) await send('/api/globals/settings', settingsData)
      await loadSettings()
      live.current = none
      setChanges(none)
      setHistory([])
      reload()
      say('Published. Your site is up to date.')
    } catch (e) {
      say(`Not published: ${(e as Error).message}`)
    }
    setBusy(false)
  }

  const closePanels = () => {
    setSection('')
    setField(null)
    setSlot(null)
    setCard(null)
    setMenu(false)
  }

  const openPage = (next: string) => {
    if (next === path) return
    ;(frameRef.current?.contentDocument?.activeElement as HTMLElement | null)?.blur?.()
    setPath(next)
    setReady(0)
    setSections([])
    setPhotos([])
    closePanels()
    setLoaded({})
    // So a refresh or the back button returns here.
    window.history.replaceState(null, '', `/admin/edit-site?page=${encodeURIComponent(next.split('?')[0])}`)
  }

  /** A link was clicked on the page: go where a visitor would, staying in the editor. */
  const follow = (href: string) => {
    const doc = frameRef.current?.contentDocument
    if (href.startsWith('#')) return doc?.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' })
    const url = new URL(href, window.location.origin)
    if (url.origin !== window.location.origin) return say('Links to other websites open for your visitors, not here.')
    if (!EDITABLE.test(url.pathname)) return say('That link is not a page you can edit here.')
    pendingHash.current = url.hash.slice(1)
    openPage(url.pathname + url.search)
  }

  const setStatus = async (kind: Kind, id: number, status: 'published' | 'draft') => {
    await send(`/api/${kind}/${id}`, { _status: status }, 'PATCH')
    await refreshLists()
    reload()
  }

  /** Take a trip or story off the site. It is kept, and can be shown again. */
  const hide = async (kind: Kind, slug: string) => {
    try {
      const found = await api(`/api/${kind}?draft=true&depth=0&limit=1&where[slug][equals]=${encodeURIComponent(slug)}`)
      const doc = found.docs?.[0] as { id: number; title: string; _status?: string } | undefined
      if (!doc) return say('That one could not be found.')
      if (doc._status === 'draft') return say(`“${doc.title}” has unpublished draft changes. Publish or discard them in its form first.`)
      await setStatus(kind, doc.id, 'draft')
      say(`“${doc.title}” is now hidden from your site.`, () => void setStatus(kind, doc.id, 'published').then(() => say('It is back on your site.')))
    } catch (e) {
      say((e as Error).message)
    }
  }

  const show = async (kind: Kind, id: number, title: string) => {
    try {
      await setStatus(kind, id, 'published')
      say(`“${title}” is on your site again.`)
    } catch (e) {
      say(`Not shown: ${(e as Error).message}. Finish it in its form first.`)
    }
  }

  const goTo = (key: string, select = true) => {
    if (select) {
      setSection(key)
      setField(null)
      setSlot(null)
      setCard(null)
    }
    const doc = frameRef.current?.contentDocument
    const el = doc?.querySelector<HTMLElement>(`[data-space="${key}"]`)
    if (el && doc) doc.documentElement.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + doc.documentElement.scrollTop - (narrow ? 8 : 90)), behavior: 'smooth' })
  }

  /** Move one section to where another is. */
  const moveSection = (key: string, to: number) => {
    const before = startOrder.current.sections
    const page = pageOf(key)
    const order = complete(live.current.sections[page] ?? before, before)
    const from = order.indexOf(key)
    if (from < 0 || to < 0 || to >= order.length || from === to) return
    order.splice(to, 0, ...order.splice(from, 1))
    change((c) => {
      const sections = { ...c.sections, [page]: order }
      if (same(order, before)) delete sections[page]
      return { ...c, sections }
    })
  }

  /** Pick a photo from the list: bring it into view and open its controls. */
  const goToPhoto = (next: string) => {
    const doc = frameRef.current?.contentDocument
    const el = [...(doc?.querySelectorAll<HTMLElement>(`[data-photo="${next}"]`) ?? [])].find((n) => n.offsetWidth > 0)
    setSection(narrow ? '' : (el?.closest<HTMLElement>('[data-space]')?.dataset.space ?? ''))
    setField(null)
    setCard(null)
    setSlot(next)
    if (el && doc) doc.documentElement.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + doc.documentElement.scrollTop - (narrow ? 8 : 160)), behavior: 'smooth' })
  }

  const tool = (name: string, arg: string) => {
    ;(frameRef.current?.contentDocument?.activeElement as HTMLElement | null)?.blur?.()
    if (name === 'drag') return
    if (name === 'photo') return goToPhoto(arg)
    if (name === 'add') return setAdding(arg as Kind)
    if (name === 'up' || name === 'down') {
      const before = startOrder.current.sections
      const order = complete(live.current.sections[pageOf(arg)] ?? before, before)
      moveSection(arg, order.indexOf(arg) + (name === 'up' ? -1 : 1))
      // Follow the section to its new place once it has moved.
      window.setTimeout(() => goTo(arg, false), 60)
      return
    }
    if (name === 'step') {
      const [key, slug, by] = arg.split('|')
      const row = frameRef.current?.contentDocument?.querySelector(`[data-cardlist="${key}"]`)
      const before = startOrder.current.cards[key]
      if (!row || !before) return
      const order = cardOrder(row)
      const from = order.indexOf(slug)
      const to = from + Number(by)
      if (from < 0 || to < 0 || to >= order.length) return
      order.splice(to, 0, ...order.splice(from, 1))
      change((c) => {
        const cards = { ...c.cards, [key]: order }
        if (same(order, before)) delete cards[key]
        return { ...c, cards }
      })
      // Keep the card that moved on screen.
      window.setTimeout(() => row.querySelector(`[data-card="${slug}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }), 60)
      return
    }
    if (name === 'space') {
      setMenu(false)
      return goTo(arg)
    }
    const [kind, slug] = arg.split('/')
    void hide(kind as Kind, slug)
  }
  /** ⌘Z / Ctrl Z undoes, ⌘S / Ctrl S publishes. Typing keeps its own undo. */
  const keys = (ev: KeyboardEvent) => {
    if (!(ev.metaKey || ev.ctrlKey) || ev.altKey) return
    const key = ev.key.toLowerCase()
    if (key === 's') {
      ev.preventDefault()
      if (count && !busy) void publish()
    } else if (key === 'z' && !ev.shiftKey && !(ev.target as HTMLElement).closest?.('input, textarea, [contenteditable]')) {
      ev.preventDefault()
      undo()
    }
  }
  useEffect(() => {
    Object.assign(tools.current, { follow, tool, drop: (to: string, file: File) => void dropPhoto(to, file), keys })
  })
  useEffect(() => {
    const on = (ev: KeyboardEvent) => tools.current.keys(ev)
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  // Show how it works the first time.
  useEffect(() => {
    const first = window.setTimeout(() => {
      try {
        if (localStorage.getItem('studio-help-seen')) return
        localStorage.setItem('studio-help-seen', '1')
        setPop('help')
      } catch {}
    }, 800)
    return () => window.clearTimeout(first)
  }, [])

  const media = slot ? photoIn(slot) : null
  const at = frameOf(media)
  /** The shape of the spot on the page, so a tap can centre what was tapped. */
  const [box, setBox] = useState<Box | null>(null)
  useEffect(() => {
    if (!slot) return
    const read = () => {
      const holder = [...(frameRef.current?.contentDocument?.querySelectorAll<HTMLElement>(`[data-photo="${slot}"]`) ?? [])].find((el) => el.offsetWidth > 0)
      setBox((b) => (!holder ? null : b && b.width === holder.offsetWidth && b.height === holder.offsetHeight ? b : { width: holder.offsetWidth, height: holder.offsetHeight }))
    }
    const timers = [60, 500].map((ms) => window.setTimeout(read, ms))
    return () => timers.forEach(window.clearTimeout)
  }, [slot, media, device, ready, screen, size])
  const setFrame = (next: Frame | null) => media && change((c) => ({ ...c, frame: { ...c.frame, [`${media.id}|${spaceDevice}`]: next } }))
  const ownPhone = media ? (changes.frame[`${media.id}|p`] !== undefined ? changes.frame[`${media.id}|p`] !== null : media.phoneX != null || media.phoneZoom != null) : false
  const value = field ? (changes.text[field] ?? original[field] ?? '') : ''
  const flagKey: Flag | null = section === 'home.cover' ? 'prayerFlagsHomeHero' : section === 'home.why' || section === 'about.why' ? 'prayerFlagsBands' : null
  const here = sections.find((s) => s.key === section)
  const shared = SHARED[section.split('.')[0]]
  // The cover sections also carry their photo.
  const sectionPhoto = section === 'home.cover' ? 'settings.heroImage' : section === 'home.about' ? 'settings.portrait' : section === 'home.signoff' ? 'settings.signoffImage' : null
  const spaceSliders: [Side, string, number | null | undefined][] = [
    ['t', 'Space above', metrics?.t],
    ['b', 'Space below', metrics?.b],
    ['g', 'Gap under the heading', metrics?.g],
  ]
  const spaceChanged = (['t', 'b', 'g'] as Side[]).some((side) => mergeSpacing(settings?.spacing, changes.space)[section]?.[spaceDevice]?.[side] !== undefined)
  const flagOn = flagKey ? (changes.flags[flagKey] ?? settings?.[flagKey] !== false) : false
  const setFlag = (on: boolean) => {
    if (!flagKey) return
    change((c) => {
      const flags = { ...c.flags, [flagKey]: on }
      if (on === (settings?.[flagKey] !== false)) delete flags[flagKey]
      return { ...c, flags }
    })
  }

  const open = Boolean(field || slot || section || card)
  // The panel lists sections in the order the page currently shows them.
  const movableKeys = complete(changes.sections[pageOf(loadedOrder.sections[0] ?? '')] ?? loadedOrder.sections, loadedOrder.sections)
  const shownSections = arrangeByKey(sections, movableKeys, (n) => n.key)
  const current = path.split('?')[0]
  // A trip, story or place page names its record in the text it lets you edit.
  const record = Object.keys(original).find((id) => id.startsWith('doc.'))?.split('.')
  const form = /^\/(trips|journal|destinations)\//.test(current) && record ? `/admin/collections/${record[1]}/${record[2]}` : null

  return (
    <div className="st-editor" data-device={device} data-narrow={narrow}>
      <div className="st-canvas" ref={canvasRef}>
        <div className="st-holder" style={{ width: frame.w * frame.scale, height: frame.h * frame.scale }}>
          <iframe key={path} ref={frameRef} src={path} title="Your page" onLoad={onLoad} style={{ width: frame.w, height: frame.h, transform: `scale(${frame.scale})` }} />
        </div>
        {!ready && <span className="st-loading">Loading your page…</span>}
      </div>

      {(() => {
        const back = leaving ? (
          <span className="st-leave">
            Leave and lose {count} unpublished {count === 1 ? 'change' : 'changes'}?
            <Link className="st-btn" href="/admin">
              Leave
            </Link>
            <button type="button" className="st-btn" onClick={() => setLeaving(false)}>
              Stay
            </button>
          </span>
        ) : count ? (
          <button type="button" className="st-btn st-back" aria-label="Back to Studio" onClick={() => setLeaving(true)}>
            {narrow ? <ArrowLeft size={18} aria-hidden /> : '← Studio'}
          </button>
        ) : (
          <Link className="st-btn st-back" href="/admin" aria-label="Back to Studio">
            {narrow ? <ArrowLeft size={18} aria-hidden /> : '← Studio'}
          </Link>
        )
        const choose = (
          <select className="st-select" aria-label="Page to edit" value={current} onChange={(e) => openPage(e.target.value)}>
            <optgroup label="Pages">
              {PAGES.map((p) => (
                <option key={p.path} value={p.path}>
                  {p.label}
                </option>
              ))}
            </optgroup>
            {docPages.map((g) => (
              <optgroup key={g.group} label={g.group}>
                {g.pages.map((p) => (
                  <option key={p.path} value={p.path}>
                    {p.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        )
        const publishButton = (
          <button type="button" className="st-btn st-primary st-publish" title="Publish (⌘S)" onClick={publish} disabled={!count || busy}>
            {count ? (narrow ? `Publish ${count}` : `Publish ${count} ${count === 1 ? 'change' : 'changes'}`) : 'Published'}
          </button>
        )
        const openNew = () => (closePanels(), setPop(pop === 'new' ? null : 'new'))
        const openPhotos = () => (setPop(null), setPicker({ slot: null }))
        const openSections = () => (setPop(null), closePanels(), setMenu(!menu))
        const details = form && (
          <Link className="st-btn" href={form} target={narrow ? undefined : '_blank'}>
            All details
          </Link>
        )
        const sizes = (
          <div className="st-seg" role="group" aria-label="Screen size">
            <button type="button" aria-pressed={device === 'desktop'} aria-label="Desktop" title="Desktop" onClick={() => setDevice('desktop')}>
              <Monitor size={15} aria-hidden />
            </button>
            <button type="button" aria-pressed={device === 'phone'} aria-label="Phone" title="Phone" onClick={() => setDevice('phone')}>
              <Smartphone size={15} aria-hidden />
            </button>
          </div>
        )
        const dark = theme === 'dark' ? 'Light mode' : 'Dark mode'
        const themeIcon = theme === 'dark' ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />
        /** Title and ✕ at the top of a menu. */
        const popHead = (title: string) => (
          <div className="st-pop-head">
            <b>{title}</b>
            <button type="button" aria-label="Close" onClick={() => setPop(null)}>
              <X size={18} aria-hidden />
            </button>
          </div>
        )
        const popups = (
          <>
            {pop === 'new' && (
              <div className="st-pop">
                {popHead('Add something new')}
                {(Object.keys(KINDS) as Kind[]).map((k) => (
                  <button type="button" key={k} onClick={() => (setPop(null), setAdding(k))}>
                    New {KINDS[k].one}
                  </button>
                ))}
              </div>
            )}
            {pop === 'help' && (
              <div className="st-pop st-help">
                {popHead('How to edit')}
                <h2>This is your site. Change it where you see it.</h2>
                <dl>
                  <dt>Words</dt>
                  <dd>{narrow ? 'Tap them and type.' : 'Click them and type.'}</dd>
                  <dt>Photos</dt>
                  <dd>{narrow ? 'Tap one to change or reframe it.' : 'Click one, or drag a new one onto it.'}</dd>
                  <dt>Cards</dt>
                  <dd>{narrow ? 'Tap Arrange below to reorder, hide or add.' : 'Hover: Move or Hide. “+ Add” makes a new one.'}</dd>
                  <dt>Sections</dt>
                  <dd>{narrow ? 'Also under Arrange: move them, or change spacing.' : 'Hover: ↑ ↓ to move, Spacing to adjust.'}</dd>
                  <dt>Other pages</dt>
                  <dd>{narrow ? 'Tap links, or pick a page at the top.' : 'Click links as a visitor would.'}</dd>
                  <dt>Save</dt>
                  <dd>{narrow ? 'Publish.' : 'Publish (⌘S).'} Nothing changes until then.</dd>
                </dl>
                <button type="button" className="st-btn st-primary" onClick={() => setPop(null)}>
                  Got it
                </button>
              </div>
            )}
          </>
        )
        if (narrow)
          return (
            <>
              <header className="st-top">
                {back}
                {!leaving && (
                  <PagePicker groups={[{ group: 'Pages', pages: PAGES }, ...docPages]} current={current} onPick={openPage} />
                )}
                {!leaving && publishButton}
              </header>
              <nav className="st-dock" aria-label="Editing tools">
                <button type="button" aria-expanded={pop === 'new'} onClick={openNew}>
                  <Plus size={20} aria-hidden /> New
                </button>
                <button type="button" onClick={openPhotos}>
                  <Images size={20} aria-hidden /> Photos
                </button>
                <button type="button" aria-pressed={arrange} onClick={() => (closePanels(), setPop(null), setArrange(!arrange), arrange && say('Back to editing words and photos.'))}>
                  <Move size={20} aria-hidden /> Arrange
                </button>
                <button type="button" onClick={undo} disabled={!history.length}>
                  <Undo2 size={20} aria-hidden /> Undo
                </button>
                <button type="button" aria-expanded={pop === 'more'} onClick={() => (closePanels(), setPop(pop === 'more' ? null : 'more'))}>
                  <MoreHorizontal size={20} aria-hidden /> More
                </button>
              </nav>
              {pop === 'more' && (
                <div className="st-pop">
                  {popHead('More')}
                  <span className="st-pop-row">
                    Preview as {sizes}
                  </span>
                  <button type="button" onClick={openSections}>
                    All photos and sections
                  </button>
                  <button type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                    {dark}
                  </button>
                  <a href={current} target="_blank" rel="noreferrer">
                    View the live page
                  </a>
                  {form && <Link href={form}>All details of this page</Link>}
                  <button type="button" onClick={() => setPop('help')}>
                    How to edit
                  </button>
                </div>
              )}
              {popups}
              {arrange && !open && !menu && !pop && (
                <div className="st-arranging" role="status">
                  <p>
                    <b>Arranging</b>
                    <span>Scroll to move, hide or add.</span>
                  </p>
                  <button type="button" className="st-btn st-primary" onClick={() => (setArrange(false), say('Back to editing words and photos.'))}>
                    <X size={16} aria-hidden /> Done
                  </button>
                </div>
              )}
            </>
          )
        return (
          <header className="st-bar">
            {back}
            {choose}
            <button type="button" className="st-btn" aria-expanded={pop === 'new'} onClick={openNew}>
              <Plus size={16} aria-hidden /> New
            </button>
            <button type="button" className="st-btn" onClick={openPhotos}>
              <Images size={16} aria-hidden /> Photos
            </button>
            <button type="button" className="st-btn" aria-expanded={menu} onClick={openSections}>
              <Layers size={16} aria-hidden /> Sections
            </button>
            {details}
            <span className="st-divide" aria-hidden />
            {sizes}
            <button type="button" className="st-btn st-icon st-hidesm" aria-label={dark} title={dark} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              {themeIcon}
            </button>
            <a className="st-btn st-icon st-hidesm" href={current} target="_blank" rel="noreferrer" aria-label="View the live page" title="View the live page">
              <ExternalLink size={16} aria-hidden />
            </a>
            <button type="button" className="st-btn st-icon" aria-label="How to edit" title="How to edit" aria-expanded={pop === 'help'} onClick={() => setPop(pop === 'help' ? null : 'help')}>
              <HelpCircle size={16} aria-hidden />
            </button>
            <button type="button" className="st-btn st-icon" aria-label="Undo" title="Undo (⌘Z)" onClick={undo} disabled={!history.length}>
              <Undo2 size={16} aria-hidden />
            </button>
            {publishButton}
            {popups}
          </header>
        )
      })()}

      {/* A tap outside an open menu or panel only closes it, never presses what is underneath. */}
      {(pop !== null || (narrow && (open || menu))) && (
        <div
          className="st-scrim"
          aria-hidden
          onClick={() => {
            setPop(null)
            // On a computer the side panels stay: clicking the page moves on to the next thing.
            if (narrow) closePanels()
          }}
        />
      )}

      {menu && (
      <nav className="st-pane st-left" aria-label="Photos and sections on this page">
        <button type="button" className="st-close" aria-label="Close" onClick={() => setMenu(false)}>
          ×
        </button>
        {photos.length > 0 && <span className="st-fig">Photos</span>}
        {photos.map((p) => (
          <button type="button" key={p} aria-current={p === slot} onClick={() => (setMenu(false), goToPhoto(p))}>
            {photoName(p)}
          </button>
        ))}
        <span className="st-fig">On this page</span>
        {shownSections.map((n) => {
          const at = movableKeys.indexOf(n.key)
          const sortable = at >= 0 && movableKeys.length > 1
          return (
            <div className="st-row" key={n.key}>
            <button
              type="button"
              aria-current={n.key === section}
              draggable={at >= 0 && movableKeys.length > 1}
              className={at >= 0 && movableKeys.length > 1 ? 'st-sortable' : undefined}
              onDragStart={(e) => e.dataTransfer.setData('text/plain', n.key)}
              onDragOver={(e) => at >= 0 && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                moveSection(e.dataTransfer.getData('text/plain'), at)
              }}
              onClick={() => (setMenu(false), goTo(n.key))}
            >
              {n.label}
            </button>
              {sortable && (
                <>
                  <button type="button" className="st-arrow" aria-label={`Move ${n.label} up`} disabled={at === 0} onClick={() => (moveSection(n.key, at - 1), window.setTimeout(() => goTo(n.key, false), 60))}>
                    <ArrowUp size={16} aria-hidden />
                  </button>
                  <button type="button" className="st-arrow" aria-label={`Move ${n.label} down`} disabled={at === movableKeys.length - 1} onClick={() => (moveSection(n.key, at + 1), window.setTimeout(() => goTo(n.key, false), 60))}>
                    <ArrowDown size={16} aria-hidden />
                  </button>
                </>
              )}
            </div>
          )
        })}
        {hidden.length > 0 && <span className="st-fig">Not on your site</span>}
        {hidden.map((h) => (
          <button type="button" key={`${h.kind}${h.id}`} onClick={() => show(h.kind, h.id, h.title)}>
            Show “{h.title}”
          </button>
        ))}
      </nav>
      )}

      {open && (
      <aside className="st-pane st-right" data-kind={field ? 'text' : slot ? 'photo' : 'section'}>
        <button type="button" className="st-close" aria-label="Close" onClick={closePanels}>
          ×
        </button>
        <h2>{field ? fieldName(field) : slot ? photoName(slot) : (here?.label ?? 'Edit your page')}</h2>
        {narrow && (
          <button type="button" className="st-btn st-primary st-done" onClick={closePanels}>
            Done
          </button>
        )}

        {field ? (
          <>
            <p>{narrow ? 'Left empty, the original wording comes back.' : 'Type on the page, or here. Left empty, the original wording comes back.'}</p>
            <textarea
              rows={field === 'settings.manifesto' ? 9 : 4}
              maxLength={field.startsWith('copy.') ? 400 : undefined}
              value={value}
              aria-label={fieldName(field)}
              autoFocus={narrow}
              onChange={(e) => {
                const next = e.target.value
                change((c) => {
                  const text = { ...c.text, [field]: next }
                  if (next === original[field]) delete text[field]
                  return { ...c, text }
                })
              }}
            />
          </>
        ) : slot ? (
          <>
            <div className="st-replace">
              <label className="st-btn st-primary st-file">
                <ImageUp size={16} aria-hidden /> {busy ? 'Uploading…' : narrow ? 'Upload from phone' : 'Upload a photo'}
                <input
                  type="file"
                  accept={ACCEPT}
                  disabled={busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (file && slot) void dropPhoto(slot, file)
                  }}
                />
              </label>
              <button type="button" className="st-btn" disabled={busy} onClick={() => setPicker({ slot })}>
                <Images size={16} aria-hidden /> My library
              </button>
            </div>
            {media && (
              <>
                <div className="st-seg st-screens" role="group" aria-label="Frame this photo for">
                  <button type="button" aria-pressed={device === 'phone'} onClick={() => setDevice('phone')}>
                    <Smartphone size={15} aria-hidden /> Phones
                  </button>
                  <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>
                    <Monitor size={15} aria-hidden /> Computers
                  </button>
                </div>
                <Framer photo={media} box={box} frame={at} onChange={setFrame} />
                {device === 'phone' && ownPhone && (
                  <button type="button" className="st-btn" onClick={() => setFrame(null)}>
                    Frame phones like computers
                  </button>
                )}
                {(media.width ?? 0) < 2000 && slot.endsWith('heroImage') && <p>This photo is {media.width}px wide. For a sharp cover, use one at least 2400px wide.</p>}
              </>
            )}
            {!narrow && <p>You can also drag the photo on the page, or drop a new one onto it.</p>}
          </>
        ) : card ? (
          <>
            <p>This card is filled in from the {card.label} itself, so change it there.</p>
            <Link className="st-btn" href={card.href} target="_blank">
              Open your {card.label === 'story' ? 'stories' : `${card.label}s`} ↗
            </Link>
          </>
        ) : (
          !section && <p>Tap or click any text to rewrite it, or a photo to replace it. Nothing changes on your site until you press Publish.</p>
        )}

        {here && !field && !(narrow && slot) && (
          <>
            <span className="st-fig">Spacing · {device === 'phone' ? 'phones' : 'desktop'}</span>
            {shared && <p>Applies to {shared}.</p>}
            {spaceSliders.map(
              ([side, label, value]) =>
                typeof value === 'number' && (
                  <label key={side} className="st-slider">
                    <span>
                      {label} <output>{value}px</output>
                    </span>
                    <input type="range" min={0} max={MAX_SPACE} step={2} value={value} onChange={(e) => setSpace(side, +e.target.value)} />
                  </label>
                ),
            )}
            <button type="button" className="st-btn" disabled={!spaceChanged} onClick={() => (['t', 'b', 'g'] as Side[]).forEach((side) => setSpace(side, null))}>
              Back to the original spacing
            </button>
            <p>{narrow ? 'This sets the spacing on phones. Set desktop spacing from a computer.' : `Or drag the pink handles on the page. Switch to ${device === 'phone' ? 'Desktop' : 'Phone'} above to set that size separately.`}</p>
            {sectionPhoto && !slot && (
              <button type="button" className="st-btn" onClick={() => setSlot(sectionPhoto)}>
                Change this photo
              </button>
            )}
          </>
        )}

        {flagKey && !field && !(narrow && slot) && (
          <>
            <span className="st-fig">Prayer flags</span>
            <div className="st-seg" role="group" aria-label="Prayer flags">
              <button type="button" aria-pressed={flagOn} onClick={() => setFlag(true)}>
                On
              </button>
              <button type="button" aria-pressed={!flagOn} onClick={() => setFlag(false)}>
                Off
              </button>
            </div>
            {changes.flags[flagKey] === true && <p>The flags appear once you publish.</p>}
          </>
        )}
        {section === 'home.about' && !field && (
          <Link className="st-btn" href="/admin/globals/settings" target="_blank">
            Edit the numbers in settings ↗
          </Link>
        )}
      </aside>
      )}

      {picker && (
        <PhotoPicker
          current={picker.slot ? photoIn(picker.slot)?.id : undefined}
          onUse={picker.slot ? (photo) => (placePhoto(picker.slot!, photo), say('Photo placed. Press Publish to put it on your site.')) : undefined}
          onClose={() => setPicker(null)}
          onDeleted={forgetPhotos}
        />
      )}

      {adding && (
        <AddCard
          kind={adding}
          onClose={() => setAdding(null)}
          onAdded={(next, label) => {
            setAdding(null)
            void refreshLists()
            openPage(next)
            say(`“${label}” is on your site. Click anything here to finish it.`)
          }}
        />
      )}

      <div className="st-toast" role="status" data-show={!!note}>
        {note}
        {undoNote && (
          <button
            type="button"
            onClick={() => {
              undoNote()
              setUndoNote(null)
            }}
          >
            Undo
          </button>
        )}
      </div>
    </div>
  )
}
