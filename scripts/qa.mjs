/**
 * Front-end quality check:  npm run qa   (dev server must be running)
 *   QA_URL=https://staging.example.com npm run qa   to check another host.
 *
 * Every public page, at desktop / small laptop / phone, in light and dark:
 *  - console and page errors, broken images
 *  - sideways overflow
 *  - content left invisible after scrolling (stuck reveal animations)
 *  - rows marked data-qa-equal: side-by-side cards share top and bottom
 *  - every in-page #link lands below the fixed header and sticky bars
 *  - flows: section links work repeatedly with back in between, back restores
 *    the exact position, no page blinks, every trip overview is the same height
 * Exits non-zero if anything fails.
 */
import { chromium } from 'playwright'

const BASE = process.env.QA_URL || 'http://localhost:3000'
const CHROME = process.env.QA_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const VIEWPORTS = [
  [1440, 900],
  [1280, 720],
  [390, 844],
]
const THEMES = ['light', 'dark']

const api = async (path) => (await fetch(BASE + path)).json()
const slugs = async (col) => (await api(`/api/${col}?limit=100&depth=0&select[slug]=true`)).docs.map((d) => d.slug)

const pages = ['/', '/journal', '/journal?kind=guide', '/trips', '/destinations', '/about', '/work-with-me', '/this-page-does-not-exist']
for (const s of await slugs('posts')) pages.push(`/journal/${s}`)
for (const s of await slugs('trips')) pages.push(`/trips/${s}`)
for (const s of await slugs('destinations')) pages.push(`/destinations/${s}`)

const browser = await chromium.launch({ executablePath: CHROME })
const failures = []
const fail = (where, msg) => failures.push(`${where}: ${msg}`)

for (const theme of THEMES) {
  for (const [w, h] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'no-preference' })
    await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme)
    for (const path of pages) {
      const where = `${path} [${w}x${h} ${theme}]`
      const page = await ctx.newPage()
      page.on('pageerror', (e) => fail(where, `page error: ${e.message}`))
      page.on('console', (m) => {
        if (m.type() === 'error' && !/Failed to load resource.*404/.test(m.text()) && !/tile\.openstreetmap/.test(m.text()))
          fail(where, `console: ${m.text().slice(0, 160)}`)
      })
      await page.goto(BASE + path, { waitUntil: 'networkidle' })
      // Walk the page so lazy images and scroll animations run.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += Math.round(innerHeight * 0.6)) {
          scrollTo({ top: y, behavior: 'instant' })
          await new Promise((r) => setTimeout(r, 90))
        }
      })
      await page.waitForTimeout(900)
      const r = await page.evaluate(() => {
        const out = {}
        out.overflow = document.documentElement.scrollWidth - innerWidth
        out.brokenImages = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').map((i) => i.src.slice(-60))
        // anything inside the viewport still faded out
        out.stuck = [...document.querySelectorAll('.reveal:not(.rail), .rail-anim')].filter((e) => {
          const b = e.getBoundingClientRect()
          return b.bottom > innerHeight * 0.15 && b.top < innerHeight * 0.6 && b.height > 0 && +getComputedStyle(e).opacity < 0.98
        }).length
        out.unequal = [...document.querySelectorAll('[data-qa-equal]')].flatMap((g) => {
          const kids = [...g.children].filter((k) => k.getBoundingClientRect().height > 0)
          const rects = kids.map((k) => k.getBoundingClientRect())
          if (rects.length < 2 || Math.abs(rects[0].top - rects[1].top) > 2) return [] // stacked (phone): nothing to compare
          const t = rects.map((x) => Math.round(x.top)), bt = rects.map((x) => Math.round(x.bottom))
          return Math.max(...t) - Math.min(...t) > 1 || Math.max(...bt) - Math.min(...bt) > 1 ? [`tops ${t} bottoms ${bt}`] : []
        })
        out.anchors = [...new Set([...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')).filter((h) => h.length > 1 && h !== '#main'))]
        return out
      })
      if (r.overflow > 1) fail(where, `sideways overflow ${r.overflow}px`)
      if (r.brokenImages.length) fail(where, `broken images ${r.brokenImages.join(', ')}`)
      if (r.stuck) fail(where, `${r.stuck} element(s) still invisible after scrolling`)
      for (const u of r.unequal) fail(where, `side-by-side cards not aligned (${u})`)

      // In-page anchors: light theme only (same layout in dark).
      if (theme === 'light') {
        for (const hash of r.anchors) {
          const link = page.locator(`a[href="${hash}"]:visible`).first()
          if (!(await link.count())) continue
          await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
          await page.waitForTimeout(150)
          try {
            await link.click({ timeout: 4000 })
          } catch {
            continue // off-screen on this layout (e.g. a desktop-only bar on a phone)
          }
          await page.waitForTimeout(1300)
          const pos = await page.evaluate((id) => {
            const el = document.getElementById(id.slice(1))
            if (!el) return null
            // Lowest bottom edge of anything fixed/sticky at the top of the screen.
            const covers = [...document.querySelectorAll('header, .sticky, [class*="sticky"]')]
              .map((e) => e.getBoundingClientRect())
              .filter((b) => b.top <= 1 + 64 && b.bottom > 0 && b.bottom < innerHeight / 2 && b.width > innerWidth * 0.6) // full-width bars only
              .map((b) => b.bottom)
            return { top: el.getBoundingClientRect().top, covered: Math.max(64, ...covers), vh: innerHeight }
          }, hash)
          if (!pos) fail(where, `${hash}: link target missing`)
          else if (pos.top < pos.covered - 1) fail(where, `${hash}: lands under the sticky bars (top ${Math.round(pos.top)} < ${Math.round(pos.covered)})`)
          else if (pos.top > pos.vh * 0.6 && pos.top > pos.covered + 40) {
            // Fine only if the page simply can't scroll further.
            const atEnd = await page.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 2)
            if (!atEnd) fail(where, `${hash}: didn't scroll to its section (top ${Math.round(pos.top)})`)
          }
        }
      }
      await page.close()
    }
    await ctx.close()
  }
}
// ---------------------------------------------------------------------------
// Flows: navigation must never blink, jump or lose its place.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  const page = await ctx.newPage()
  const where = 'flows'
  const dimmedFrames = () =>
    page.evaluate(() => (window.__qa || []).filter((o) => o < 0.99).length)
  const watch = () =>
    page.evaluate(() => {
      window.__qa = []
      const t = () => {
        const m = document.getElementById('main')
        if (m) window.__qa.push(+getComputedStyle(m).opacity)
        if (window.__qa.length < 120) requestAnimationFrame(t)
      }
      requestAnimationFrame(t)
    })
  const topOf = (id) => page.evaluate((i) => Math.round(document.getElementById(i)?.getBoundingClientRect().top ?? -9999), id)

  // Cross-page section link, back, and again (twice).
  await page.goto(BASE + '/trips', { waitUntil: 'networkidle' })
  const privateLink = page.locator('a[href="/work-with-me#contact"]').first()
  if (await privateLink.count()) {
    for (const round of [1, 2]) {
      await watch()
      await privateLink.click()
      await page.waitForURL(/work-with-me/)
      await page.waitForTimeout(1800)
      const t = await topOf('contact')
      if (Math.abs(t - 152) > 20) fail(where, `round ${round}: "Plan a private trek" didn't land on the form (top ${t})`)
      if (await dimmedFrames()) fail(where, `round ${round}: page blinked/faded on navigation`)
      await page.goBack()
      await page.waitForTimeout(1200)
    }
  }
  // Back restores the exact position (same page, filter-style URL change).
  await page.goto(BASE + '/work-with-me', { waitUntil: 'networkidle' })
  await page.evaluate(() => scrollTo({ top: 600, behavior: 'instant' }))
  await page.waitForTimeout(300)
  const service = page.locator('a[href^="/work-with-me?type="]').first()
  if (await service.count()) {
    // The click itself may nudge the page to bring the card into view; expect that spot.
    await page.evaluate(() => addEventListener('click', () => (window.__clickedAt = Math.round(scrollY)), { capture: true, once: true }))
    await service.click()
    const clickedAt = await page.evaluate(() => window.__clickedAt)
    await page.waitForTimeout(1500)
    await page.goBack()
    await page.waitForTimeout(1200)
    const y = await page.evaluate(() => Math.round(scrollY))
    if (Math.abs(y - clickedAt) > 4) fail(where, `back from a service card returned to ${y}px instead of ${clickedAt}px`)
  }
  // Every trip's overview row has the same height on desktop.
  const heights = []
  for (const sl of await slugs('trips')) {
    await page.goto(`${BASE}/trips/${sl}`, { waitUntil: 'networkidle' })
    const h = await page.evaluate(() => Math.round(document.querySelector('[data-qa-equal]')?.getBoundingClientRect().height ?? 0))
    heights.push(`${sl}:${h}`)
  }
  if (new Set(heights.map((x) => x.split(':')[1])).size > 1) fail(where, `trip overview heights differ (${heights.join(', ')})`)
  await ctx.close()
}

await browser.close()

const checked = pages.length * VIEWPORTS.length * THEMES.length
if (failures.length) {
  console.log(`✘ ${failures.length} problem(s) across ${checked} page views:\n`)
  for (const f of failures) console.log(' - ' + f)
  process.exitCode = 1
} else console.log(`✔ ${checked} page views checked (${pages.length} pages × ${VIEWPORTS.length} sizes × light/dark) — no problems found`)
