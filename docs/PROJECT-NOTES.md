# Go Beyond The Trails: project notes

The single source of truth for how this site looks, moves, stays secure, and what's still to do.
**Update this file whenever a design rule, security rule or pending item changes.**
Security detail lives in [`../SECURITY.md`](../SECURITY.md).

---

## 1. Brand

- **Name:** comes from Studio → Site settings → Brand → Site name. Current value: "Go Beyond The Trails". Never hard-code the name.
- **Logo:** `LogoMark` / `Logo` in `src/components/site/Brand.tsx`.
  - The mark is a cut-paper peak with a dotted trail carved through it. The trail carries on past the summit to an ember sun.
  - The mark uses `currentColor`; the sun is always ember `#ee6b17`.
  - The favicon `src/app/(frontend)/icon.svg` is the same mark on moss.
- **Voice:** warm, practical, honest. Use metric units, and never call a high-altitude trek "easy".
- **Photos:** use real trip photos for anything sold or reported. AI or illustrated art is only decoration and must be ticked "Is illustration" in Media.
- **Hero photo:** should be at least 2400px wide.

## 2. Design tokens (`src/app/(frontend)/styles.css`, `@theme`)

| Role | Token | Hex | Rule |
|---|---|---|---|
| Page | paper | #f0eadc | 60% of every screen (warm map paper, never plain white) |
| Quiet panel | stone | #e7e0ce | cards, newsletter box. Too close to paper to separate a *section* |
| Section band | sage | #d8dab3 | full-width colour sections (e.g. "why I walk"). Use olive text |
| Actions | moss / moss-deep | #4f6814 / #3f5410 | primary buttons, walked footprints, active states |
| Headings on light | ink | #1c1a18 | |
| Body secondary | earth | #6b5d4d | 4.5:1+ on paper and stone, **not** on sage |
| Dark text on sage | olive | #404823 | 6.7:1 on sage |
| Dark sections | night / olive | #212512 / #404823 | footer, sign-off |
| Accent | ember (decor), ember-ink (text) | #ee6b17 / #b3470b | eyebrows, sun, trail marker. ember-ink on peach is large text only |
| Accent 2 | violet (decor), violet-ink (text) | #8879e1 / #5b4bc4 | handwritten notes, symbols |
| Tints | lavender, peach, citron, glacier | | status badges only |

- **Type:**
  - Bricolage Grotesque (`.display`, weight 560, `wdth` 92) for headings.
  - DM Sans for body text: weight 450, line-height 1.55, `text-wrap: pretty` on paragraphs.
  - Caveat (`.hand`) for short handwritten asides only, always slightly rotated.
- **Radii:** buttons 16px, cards 24px, tiles 12px. Never capsule-shaped buttons.
- **Light and dark mode:** the same tokens get night values under `html[data-theme='dark']` in `styles.css`.
  - Constant across themes: `forest` (dark panels, formerly bg-olive), `night`, `cream`, `sand`, `ember` and the pastel badge tints.
  - Use `bg-card` (#f9f6ee in light mode, never pure white), never `bg-white`, for surfaces that should darken. `bg-white` is only for polaroid frames.
  - **Light islands:** badges, cream panels, `.btn-light`, `.btn-sand`, polaroids and anything with `.tokens-light` (the footer) keep light text tokens, so nothing turns light-on-light. A new always-light surface needs `.tokens-light` or one of those background classes.
  - Text that must stay dark on a fixed light surface uses a literal colour (`text-[#1c1a18]`).
  - Maps invert their tiles in dark mode; elevation charts use token colours.
  - **Toggle:** a sun/moon icon in the nav (`ThemeToggle.tsx`). A script in `<head>` applies the saved choice, or the device setting, before first paint, so there is no flash. The choice is saved in `localStorage`. The site follows the device setting live until someone chooses.
- **Contrast:** every text pair must pass WCAG AA (4.5:1, or 3:1 for text 24px+). Check new pairs before using them.

## 3. Layout and spacing

- **Content grid:** max width 1440px, gutters 20 / 48 / 120px (mobile / md / lg).
  - Full-bleed rows (rails) must use `.gutter-x` so their first and last cards line up with headings at every width, including above 1440px.
  - The header uses the same 120px gutter from `xl` up.
- **Section rhythm (one rule, in `styles.css` → "Section rhythm"):** every `[data-space]` section gets `--sec` above and below: **60px desktop, 40px phones**, so content to content is **120 / 80px** whatever the background.
  - **Never put `pt-*`, `pb-*` or `py-*` on a `[data-space]` section.** The rule sets it; Studio spacing (`#site-spacing`, `!important`) overrides it per section.
  - The first section under a hero gets `--sec-first` (50px) automatically (CSS sibling selector, so it still works after sections are reordered).
  - Heading to content: `--sec-head` (**50px desktop, 32px phones**) on whatever follows a `.section-head`.
  - **Optical corrections (equal numbers don't look equal):** a colour edge (sage band, stone section, footer) gets `--edge-x` (24px desktop / 16px phones) extra on both sides; mark coloured sections with `.edge` (ridge bands also `.ridge-band`). A ridge sits in its own margin (`--ridge` / `--ridge-foot` + `--edge-x`). The hiker trail under a rail sits inside the section's bottom space (`--trail`), because the eye measures from the cards.
  - A page ending on a coloured band: the footer ridge sits on the band (no strip of paper); after the home sign-off photo it sits on the photo.
  - Dark mode: the footer is darker than the page (`#080a05`) so its ridge stays visible.
  - New section types: add `data-space="page.name"` and the rhythm applies. A band without `data-space` breaks the rhythm.
  - Don't stack padding plus margin plus inner padding. Measure with a script, not by eye.
- **Card padding: three tiers only.** Tile (FAQ, itinerary day, highlight) `p-5 md:p-6`; card (services, booking panel, included lists, sign-up thanks) `p-6 md:p-8`; panel (newsletter, contact form, dates/private panels, empty states, CTA blocks) `p-6 md:p-10`. The departure row's photo inset (`p-3 md:p-4`) and polaroids are their own thing.
- **Type gaps:** eyebrow → heading 12px (`mt-3`); section heading → paragraph 16px (`mt-4`); card heading → paragraph 12px (`mt-3`); text → buttons 32px (`mt-8`); handwritten note ↔ heading `mt-3`/`mt-4`. Tilted `p.hand` notes are `width: fit-content` so the tilt pivots on the words (a full-width tilted block drops ~20px into the next line).
- **Rails:** with one card the trail scrubber isn't rendered (no empty band under the row).
- **Alignment:** one left edge per page (the gutter). Story text is a 680px column on that edge, not centred. In the Studio, edit pages start on the title's edge (`--gutter-h`), and sidebar section labels line up with the links.
- **Card rows:** use `TripGrid` + `TripCard`. Cards are on a CSS **subgrid**, so title, facts and price line up across a row whatever the text length. Any new card type shown in a row should do the same.
- **Mobile:**
  - Design at 375–390px first.
  - Tap targets are at least 44px.
  - Overlapping collages stack on phones.
  - Footer links sit in 2 columns.
  - The trip page's booking bar sits at the bottom (thumb zone).

**Space below a hero is 50px, on every page and screen size** (automatic via `--sec-first`; below the sticky filter/section bar on pages that have one).

### Page patterns (use these for every new index page)

| Pattern | Component | Rule |
|---|---|---|
| Photo hero | `PageHero` (`components/site/Page.tsx`) | **Every hero, including the homepage, uses `.hero-size`.** Desktop: 90% of the screen, capped at 880px (810px on 1440×900). Phones: at least 88% of the screen, growing only when the content needs it. **Every hero arrives the same way:** each line rises in turn (`.hero-rise > *` with `--i`), the side card (`.hero-aside`) arrives last, and the photo eases in (`ken-burns`). On scroll it shrinks into a rounded card. The homepage alone is **full screen** (`h-[100svh]`) and centres its words (it's the front door). It has no fade at the bottom (tried and rejected: white fade, frosted glass, clear glass, photo-coloured fade); a trail of light boot prints walks down as a scroll cue (links to `#explore`), with a trail of boot prints walking down as a scroll cue (links to `#explore`); other pages put the title bottom-left, with real counted numbers and a Spotlight card on the right. The header is transparent over every hero |
| Hero call to action | `Spotlight` (`Page.tsx`) | The one thing on a hero we want clicked (latest story, next departure, most explored place, a trip's price). Photo thumbnail, live tag with a pulsing ember dot, the facts, and a real cream button. A still cream-to-citron edge (no circling light — it looked amateur), a citron status dot, a slide-in on arrival; on hover it lifts and the button turns sand. All motion is off with reduced motion. Never use a flat text card for this |
| Sticky filter bar | `FilterBar` | Sits under the header (`top-16`). Pills show live counts; long groups (regions) become a `menu` dropdown, which works without JavaScript and lives outside the scroller so it's never clipped. Counts are faceted: types within the chosen region, regions within the chosen type. Filters are URL query parameters, so they can be shared and bookmarked. **Every filter link ends in the results anchor** (`#stories`, `#departures`), so choosing one from anywhere on the page lands on the results |
| Colour band | `RidgeBand` | The sage band with a ridge edge. At most one per page, for the page's emotional moment (manifesto, how booking works, newsletter) |
| Editorial grid | `FeatureStoryCard` + `JournalCard` | Feature spans 2 columns; standard cards have fixed 2-line title and excerpt so rows line up. An end-of-grid gap is filled with an "ask me" card, never left empty |
| Departures board | `DepartureRow` (`components/site/Trips.tsx`) | Grouped by year with a sticky moss year label. Fixed columns: photo, details (dates as eyebrow, facts as stone chips, mini elevation line), price and how-to-book. Trips that have ended drop off automatically, whatever their status |
| Trip overview | trip page | Description and highlights (2–4 across) at full width, then one row: elevation card, or "At a glance" when there's no itinerary, beside the booking panel. **The row is a fixed 660px on desktop for every trip**, whatever the booking type. The booking panel lays out top to bottom with its action button at the very bottom, and the partner panel explains who handles booking. With no itinerary, the "Day by day" section still exists and says the route is being finalised, with an "Ask about this route" button. Never leave an empty column |
| Itinerary | `Itinerary.tsx` | Used on trip and story pages. **The selected day changes only on a click** (owner's request: no scroll-following). Clicking a day selects it in place (no page scroll, hand cursor, no focus scroll). Clicking a map pin selects its day and scrolls only if that day is off-screen. **The map never moves by itself:** it fits the whole route once and only the highlighted pin changes. The map is sticky at 152px |
| Steps | `BookingSteps` | Numbered symbol tiles joined by a `FootprintLine`. The copy is editable in Studio → Site settings → Trips page |
| Map | `PlacesMap` (`components/site/PlacesMap.tsx`) | Leaflet with tiles muted to the paper palette. Labelled pins link to their page; pins that would overlap merge into one ("Annapurna · Khumbu — 2 places in Nepal"), and clicking zooms in until they separate. Trip and story routes are dotted moss lines. Space is reserved while it loads. Names are HTML-escaped before they go into pins |
| Destinations filters | destinations index | Region pills (with counts) and a Country dropdown, both faceted. They filter the map and the board, and glide to `#places`. Scales to any number of destinations: the region list is fixed (5), countries live in the dropdown, and each region section wraps cards 3 per row |
| Region board | destinations index | Same shape as the departures board: sticky moss region label with symbol and count on the left, `DestinationCard`s (photo, symbol badge, live trip and story counts) on the right |
| Long-form text | `Prose` (`components/site/Prose.tsx`) | Rich text in the journal reading style. Each h2 gets an id, and `headingsOf()` builds an "In this story" contents list (About page) |
| Hero numbers | `PageHero` stats | Real counts from the data only. A value of "0" is hidden automatically |
| Empty states | inline | A symbol, a plain sentence, one button back to everything |
| Pagination | inline | Hiker icons ("Newer / Older stories") and "Page X of Y". Out-of-range pages return 404 |

## 4. Iconography

- **No generic icon-font arrows.** Use `Arrow` (cut-paper arrow, dirs right / left / up-right / down) from `Brand.tsx`.
- **Card rows (rails) have no arrow buttons.** The footprint trail under each row is the control and the progress: the sun-hat hiker (`HikerFigure`) walks it as the row moves, faces the way it moves, moves his legs only while it moves, and the prints turn round when he walks back. Click the trail to glide there, drag it (or the hiker) to scrub (snapping is paused while dragging, then it settles on the nearest card), or focus it and use the arrow keys, Home and End (`role="slider"`). `Hiker` (static icon) is still used for journal pagination.
- **Progress:** the footprint trail in `Rail.tsx`. The hiker walks to where the row is at his own pace (never more than `TOP_PACE` prints a second, easing in and out); only dragging him moves him instantly. **No prints are shown ahead of the hiker**; each print appears as he steps on it and fades behind him (`print-fade`). With reduced motion, a static trail up to where he stands.
- **Walking hiker elsewhere:** in "How booking works", `WalkingTrail.tsx` walks once when the steps come into view, at `STEP_SECONDS` per footstep with prints `STRIDE` apart. **One distance drives his position, his legs (`poseLegs`) and the prints**, so a foot lands exactly on each print. Never give the legs or prints their own CSS timing: they drift apart. The footer keeps a static boot-print trail.
- **Symbols:** Sun, Peak, Tent, Wave, Leaf and Volcano in `Symbols.tsx`. Single colour, hand-cut feel.
- **Social icons:** Simple Icons paths (CC0) in `brands.ts`. The brand is detected from the link's domain, not the field name.
- **Small UI glyphs:** lucide is still used for calendar, mountain, users, menu, check and loader. Keep those small and moss or earth coloured.

### Prayer flags (lungta)
- `PrayerFlags.tsx`: a string of flags in the **traditional order: blue, white, red, green, yellow** (sky, wind, fire, water, earth), repeating, hanging from a sagging rope across the ridge of the "why I walk" band (home, and About via `RidgeBand flags`).
- **Respect rules:**
  - **One word of Om Mani Padme Hum per flag**, in reading order along the string (the user's choice over the Wind Horse, scalloped hems, typed script and the whole mantra on every flag). Public-domain Tibetan lettering: `public/flags/mani-1-om.webp` … `mani-4-hum.webp` (source in `public/flags/SOURCE.txt`). Colours keep their own five-colour order. Cloth colour, hem, folds and motion are CSS. Never retype or redraw the script.
  - Hang them high (ridges, tops of sections), never near the bottom of a page or underfoot.
  - Keep them to meaningful moments rather than decoration everywhere.
- **Motion:**
  - each flag lifts and ripples on its own rhythm (deterministic per flag, so server and browser match);
  - the string sways slowly;
  - every ~13s a gust turns them all.
  - Reduced motion: still flags.
- **Where they hang:**
  - The sky of the **home hero**, the first thing every visitor sees.
  - The sky of the hero on **Himalayan pages only** (trips, destinations and stories with region = Himalayas, via `PageHero flags`). Not on Andes or Patagonia pages, where they'd be culturally out of place.
  - The **"why I walk" ridge bands** (home and About).
- **Admin controls:**
  - Every trip, destination and story has a sidebar **Prayer flags** choice: Automatic (on when region = Himalayas), Always show, Never show. Logic lives in `src/fields/prayerFlags.ts` (`showPrayerFlags`).
  - **Site settings → Prayer flags** has two switches: home hero sky, and the "why I walk" bands (home + About). Both default on.
- **Edge to edge:** the string is 106% of its box, so the rope enters from beyond one edge and leaves past the other; the box clips sideways (`[overflow-x:clip]`).
- **Rope colour:** light over photos (`onPhoto`), earth-brown on the sage band.
- **Sizes:** keep them small (the user found larger ones too big). Each flag is 62% of its slot, 18–44px. Desktop: 25–26 flags, about 42px. Phones: 10, about 27px.
- **Theme:** dark mode dims band flags slightly; flags over photos keep their full colour.

## 5. Motion

Principles:
- Things slide a short distance and settle; nothing bounces.
- **Smooth and unhurried (the owner's rule).** Entrances play once over about 1.2s on `--ease-glide`. Only continuous effects (hero, collage, manifesto, sign-off photo) follow the scroll wheel; entrances tied to it stepped and could stop half faded.
- Everything must be readable with no motion and no JavaScript.

| Where | What | How |
|---|---|---|
| Hero | Words rise in on load; the photo eases from a close crop (`ken-burns`); the sun turns slowly | CSS keyframes |
| Hero, on scroll | Photo shrinks into a rounded card; words drift up and fade | `view-timeline: --hero`, range `exit` |
| Section heads, cards, newsletter | Rise 28px and fade, once; cards in a row arrive by column (`--i`) | `.reveal`, `RevealBoot` adds `.is-in`, then `.is-done` so the element's own hover motion works |
| Manifesto | Each word lights up as you read down | `ScrollWords` + `.sw`, `--manifesto` timeline |
| Author collage | Notes panel and photo drift at different speeds | `.collage-panel` / `.collage-photo` |
| Field-log numbers | Count up from zero once in view | `CountUp` (rAF, ease-out expo) |
| Rails | Cards slide in from the right one by one and stop. **Only the inner `.rail-anim` moves**, never the snap target `.rail-item`; moving snap targets makes the row re-snap and jitter | IntersectionObserver trigger |
| Elevation lines | Draw themselves once visible | stroke-dashoffset |
| Sign-off | Photo settles from 1.28× to full frame | `view()` |

Rules:
- **Nothing jumps, nothing glitches** (`NavMotion.tsx`, mounted in the layout). This is a hard rule for consistency.
  - Same-page `#section` links glide to the section.
  - Links that change the page or its filters and carry a `#section` load without scrolling, then glide there. Filter links always end in the results anchor.
  - **No fades between pages.** A fade-in read as a blink; pages simply appear.
  - **Back/forward:** NavMotion restores the saved scroll position itself (positions per URL in sessionStorage, `history.scrollRestoration = 'manual'`) in a layout effect, after the new page is in the DOM but before it's painted. You never see a stale position, a jump or replayed scroll animations.
  - **How back/forward is detected:** every link click to a different URL marks one pending navigation, which that navigation consumes. Any URL change without one is back/forward. **Don't use `popstate` for this:** it reaches us after Next.js has already re-rendered, and a leftover flag from it turned the *next* click into a fake "back" (the page jumped straight to the section with no glide).
  - Code that navigates without a link (e.g. map pins) must call `markNavigation()` first.
  - A link to the page you're already on glides to its top. A link that only changes filters and has no `#section` keeps your place, then glides to the top. Links into filtered lists should carry the results anchor (e.g. `/journal?kind=gear#stories`) so they land on the results.
- **One sign-up form on the whole site: the footer's** (`#newsletter`). Pages never repeat it. Where the moment is strong, a one-line **nudge** (`NewsletterNudge` in `Forms.tsx`) glides to the footer form, puts the cursor in the email box, and records where the person came from (subscriber `source`: `trips`, `story`, `destination`; default `footer`). Current nudges: Trips "Don't see your dates?", a destination with no trips, the end of a story. The Home newsletter section and the Journal's newsletter band were removed. Nudge labels are in Page text.
- **Footer** (`Footer.tsx`, the *end* of every visit, designed with the peak-end rule):
  - **Ridge:** a night-coloured ridge rises out of whatever section comes last (no margin above, so it sits directly on sage bands).
  - **Two calm tiers** (one row of five things felt packed): **Tier 1, the invitation:** a wide newsletter band (note, title and body on the left; email form on the right; stacked on phones). **Tier 2, the map:** the brand (logo, blurb, socials) on the left, and the three link columns on the right with wide gaps (80–96px). Compact vertical rhythm (the user found the roomy version too padded): 40px below the ridge, 32px card padding, 48px between tiers, about 50px above the boot-print trail and 24px below (39px and 17px on phones). Link rows are 36px on desktop and 44px on phones (tap targets).
  - **Subscriber count:** only real numbers, shown from 25 subscribers, rounded down to 5s, or to 50s above 100.
  - **Sign-off: a boot-print trail** that reveals print by print when the footer comes into view (the big faint wordmark was removed; the walking hiker moved to the card rows and "How booking works", where far more people see him).
  - **Bottom bar:** copyright and credit, plus a "Back to top" button that glides.
  - **Text hierarchy:** headings at full opacity, body and links at 75%, meta at 60%.
  - **Spacing and targets:** an 8-point grid; every link is a 44px row; social icons are 44px boxes.
  - **Editable:** all footer wording is in Studio → Page text → Footer, including `{count}` in the subscriber line.
- **Footer:** `FooterLinks.tsx` marks the link for the current page (same path and query) as "you are here": brighter text, a citron dot, `aria-current="page"`, not clickable. Section-only links (`#contact`) are never marked current.
  - There is no global `scroll-behavior: smooth`. It made back/forward glide and replayed the hero animation, so don't add it back.
- **Anchor offset:** every element that is a link target gets `.anchor-target` (scroll-margin from `--anchor-offset`, 152px = header + sticky bar + room). Never use ad-hoc `scroll-mt-*`. Sticky things under the bars (itinerary map) use the same 152px.
- **Side-by-side cards share one grid row** so they are the same height top and bottom (e.g. the trip page's elevation/at-a-glance card + booking panel). Mark such rows `data-qa-equal` so `npm run qa` checks them.
- **Charts that stretch to fit:** draw markers as zero-length round-capped strokes with `vector-effect: non-scaling-stroke`, so they stay circles.
- **Never put `.reveal` (scroll-driven rise) on anything near the very bottom of the page** (e.g. the footer): the page can't scroll far enough for the rise to finish, so it stays shifted down. Use `.reveal-trigger` instead; it gets `.is-in` when in view but doesn't move.
- Don't put scroll reveals on items that sit beside something static (e.g. the trip overview's elevation card next to the booking panel): mid-animation they look misaligned.
- No permanent "highlighted" card in a row of equals (the old first-tile accent read as "selected"). Highlight on hover or focus only.
- **Sideways slide-ins (`reveal-left` / `reveal-right`) are desktop-only** (768px+); phones use the normal rise, because a sideways start pokes past the screen edge. As a safety net, `html { overflow-x: clip }` (clip, not hidden, so sticky bars keep working).
- Animate only `transform`, `translate`, `opacity`, `clip-path` and `border-radius`. Never animate `width`, `left` or other layout properties, and don't use `var()` inside looping keyframes (it forces the main thread to redraw them).
- Looping decoration (flags, walking prints) pauses off screen (`.is-away`, set in `Reveal.tsx`).
- Judge smoothness on `npm run build && npm start` with the laptop plugged in: the preview server is heavier, and a nearly empty battery caps Chrome at 30 frames a second.
- Don't re-render React on every scroll frame. Update the DOM directly in rAF (see `Rail.tsx`).
- Every scroll-linked effect sits inside `@media (prefers-reduced-motion: no-preference)` and `@supports (animation-timeline: view())`. Browsers without support (currently Firefox) fall back to the one-shot `.reveal`.
- Rails take exact snap positions from the buttons, which prevents end-of-scroll correction jumps.

- **Places data:** `src/lib/places.ts` holds the shared rules.
  - `pinOf`: a destination's own pin, else the middle of its linked trails.
  - `routeOf`: a trip or story's itinerary coordinates.
  - `isUpcoming`: a trip counts until it has ended.
  - `highestOf`: the highest altitude across trips and stories.
- **Footprints:** geometry lives in `components/site/Footprints.tsx` (`trailPrints`, `BootPrint`, `FootprintLine`), shared by the rail trail and the booking steps.

## 6. Content model (the Studio at `/admin`)

**What is editable:**
- Everything visitors read as content comes from the Studio: trips, stories, destinations, photos, settings and **Page text**.
- **Page text** (Studio → Settings → Page text) holds every headline, intro, handwritten note and main button label, page by page.
  - The defaults live in `src/globals/copyDefaults.ts`. The Studio fields are generated from that file, and an empty box falls back to its default.
  - **Once Page text has been saved, the Studio is the source of truth.** Saving stores every box, so changing a default in `copyDefaults.ts` won't change a saved box: edit it in the Studio (or clear the box to fall back to the default).
- **To make a new line editable:** add it to `copyDefaults.ts` and use `copy.<page>.<key>` (from `getCopy()`) in the page.
- Still in code (functional labels only): small UI words such as "View trip", "Read the story", "from", "per person", filter names, empty-state messages, "Cancellation policy", the booking form labels and the trip-card facts wording. Move any of them to Page text if you ever want to change them.


- **Posts (journal):** story, trek data, AI notes and SEO.
  - Drafts autosave.
  - `[[CHECK: …]]` markers block publishing, including through the API.
- **Trips:** booking mode `direct` (Stripe deposit), `partner` (outbound link) or `enquiry`. Spots count down on payment.
- **Destinations:** name, country, region, intro, photo, symbol, and an optional map pin (latitude and longitude; without one, the map uses the linked trails).
- **Stories:** the "trek data" panel (days, distance, high point, elevation) and the day-by-day map appear only when the story has days filled in under **Trek data → Days**. Leave them empty for gear lists or reflective pieces and the story is plain text.
- **Trips:** highlights are optional per trip (Overview → Highlights; the section hides when empty). The sidebar shows a live **Itinerary check** comparing the date range with the number of itinerary days. It warns but never blocks, because a trip may group days.
- **Media, Bookings, Inquiries, Subscribers, Users.**
- **Site settings:** brand, socials, home hero (headline, sub, note, photo, video), portrait, short bio, manifesto, stats, Trips page (how-booking-works steps), About story, AI voice and rules. The AI voice and rules are private.
- **Page text:** see above.
- Edits refresh the public pages immediately (`src/lib/revalidate.ts`).

### The Studio (`src/components/admin/studio`)
- **Look:** structure and motion from the owner's `linear.app-DESIGN.md` (12px panels, hairline borders, small type at weight 510, pill buttons, 0.16s ease, press scale 0.97); colours from the site's light and dark palettes. All styles are in `src/app/(payload)/custom.scss`.
- **Home** (`Dashboard.tsx`): real data only, read with the signed-in user's permissions. Dates are shown in UTC, like the public site.
- **Edit my site** (`/admin/edit-site`, `Editor.tsx`): the real homepage in a frame. Click text to rewrite it, drag photos to frame them (saved as the photo's focal point, so it applies wherever that photo is used), replace photos, switch prayer flags. Nothing saves until Publish; Undo and a leave warning cover mistakes.
- **The editor is the site itself, full screen** (owner's direction: "the same as the user page but with edit privileges"). Desktop is real size; controls float above it and panels appear only when something is selected. Links navigate as they do for visitors; menus, day cards and the map work. Forms never submit and links to other sites don't open.
- **On the page:** "+ Add trip/story/place" on rows of cards, "Spacing" on each section, "Hide" on trip and story cards (unpublishes, with Undo; listed under "Photos and sections → Not on your site"). Added cards are published at once, trips as "Coming soon". Code: `studio/frameTools.ts`, `studio/AddCard.tsx`.
- **From the public site:** the owner sees "Edit this page" (`site/EditButton.tsx`); it needs the `studio-owner` mark the editor leaves in the browser, then checks sign-in. Visitors get no button and no extra request.
- **Order:** cards are dragged by "⠿ Move"; sections move with ↑ ↓ on the page or by dragging in "Photos and sections". Saved in `settings.layout` (`src/lib/layout.ts`), applied on the server (`site/Arranged.tsx`, `arrangeCards`), so nothing moves after load. **Pinned:** heroes, footer and the sections tied to a filter bar (`PINNED`). **Card rows that can be ordered:** `CARD_LISTS`; departures and filtered lists keep their date order. Cards added later appear first. A page's new section must be a direct child of `<Arranged>` with `data-space` to be movable.
- **Photos:** `PhotoPicker.tsx` is the library (large thumbnails, full preview, drag in many at once, search, descriptions). Files can also be dropped straight onto a photo on the page. **All uploads go through `studio/photos.ts`:** HEIC is refused with instructions (browsers can't show it), and anything over 3200px or 4 MB is shrunk in the browser first. Payload's own upload form doesn't do that shrinking.
- **Toolbar:** + New, Photos, Sections, screen size, theme, live page, help (opens by itself the first time), Undo (⌘Z), Publish (⌘S).
- **Writing pages (trips, stories, places):** no forms. Payload still handles saving, drafts, versions, validation and rich text; what you see is our own field components in `components/admin/canvas/` (cover, title typed in place, photo tiles, tap-to-choose chips, typed lists, day-by-day timeline, map pin). Styles: `app/(payload)/pages.scss`. **Order fields in the collection config the way the public page reads.** A new field needs a `canvas` component, then `npm run generate:importmap`. Array subfields are edited by the array's component (`Lists.tsx`): adding a subfield means adding it there too.
- **Lists:** `components/admin/board/`. Picture cards (trips, journal, places), inbox (messages, bookings), people lists (subscribers, users), the photo library (Photos). Boards read with the signed-in user's permissions. Each loads the whole collection; add paging if one passes a few hundred.
- **Selecting and deleting:** `board/select.tsx` (`useSelect`, `SelectBar`). Every delete asks first, lists what goes and runs one request per item. `board/cautions.ts` says what else is affected (photos in use, linked places) and what must be kept (trips with bookings, also enforced by a `beforeDelete` hook). Nobody can delete their own account (`Users.access.delete`). A new place that stores photos must be added to `board/uses.ts`.
- **Library windows:** the editor's Photos window (browsing, not choosing) has Select and Delete too; the selection bar is drawn inside the window (`SelectBar into`). Photos deleted there are dropped from unpublished changes. **Never let a dialog open with the cursor in a text box** (it opens the phone keyboard): put `ref={startHere}` on a button.
- **Viewer (`studio/Lightbox.tsx`)** behaves like the iPhone's Photos: one tap opens (grows from the thumbnail), swipe between, swipe down to close, pinch/double-tap zoom, tap hides the bars; Delete or "Use this photo" inside it. Mouse: arrows, keyboard, click outside. Gestures are its own pointer handling on `.st-lb-stage` (no library). On phones the grid is three across and press-and-hold starts selecting; keep `grid-auto-rows: max-content` or rows overlap in the window.
- **Menus and panels in the editor:** each has its own ✕; `.st-scrim` sits behind them so an outside tap only closes (menus everywhere, side panels on phones only). Arrange mode on phones shows an "Arranging … Done" bar above the tools (`.st-arranging`), and the page moves up to make room. Text on `--st-primary`/`--st-accent` uses `--st-on-primary`, never `#fff` (those turn pale in dark mode).
- **Phone home and header** (`phone.scss`): own layout — action tiles (with a phone-only Photos tile), three counts, departures as a list, no "Up next"; 72px top bar (76px on computers). The dashboard's columns are `st-columns`; **`st-grid` belongs to the photo library**. The header mark is the site's `LogoMark`.
- **Name:** the owner's admin is called **Behind The Trails** (browser tab). "Studio" in code, folders and older notes means the same thing.
- **Sign-in page** (`components/admin/login/`): up to 4 public photos cross-fade (cover, then places and trips; hidden and draft ones never appear), a CSS mountain dawn with a sun that climbs as the boxes are filled, and a greeting by the visitor's clock. All motion stops under reduced motion.
- **Admin type:** one typeface, and only 12 / 14 / 16 / 20px plus `--st-title` (32px, 26px on phones). Don't add in-between sizes. The end of `custom.scss` holds the rule.
- **Admin icons and phone menu:** Payload's icons are enlarged to 24px and the 14–16px ones to 18px. On phones the menu slides *over* the page (end of `custom.scss`); `NavHome.tsx` slides it away after a tap, because the next page arrives with its menu already shut.
- **Profile photo:** both circles (account page and top bar) draw the whole picture with the same CSS, so they always match; `LiveAvatar.tsx` updates the small one while you drag.
- **Regions** (`src/lib/regions.ts`, `fields/region.ts`): plain text. Listed ones store a slug; anything added in the admin ("Florida") is stored as typed and appears in the site's filters once used. No migration was needed.
- **Place symbols:** 21 drawings in `Symbols.tsx`; the admin picker shows the same ones. Add one there and in `symbolFor`, nowhere else.
- **Status tags:** solid colours, identical in light and dark (`statusTone` in `lib/format.ts`; `.bd-badge` in `pages.scss`). Green open, yellow coming soon, violet waitlist, orange sold out, grey completed, red hidden or draft.
- **Netlify edits the HTML:** it adds a note about itself inside every page's `<head>`, which failed React's check (error #418) on every admin load. `src/instrumentation-client.ts` removes it before React starts. Local builds never show this; if #418 returns, compare the live HTML with a local build's.
- **Phone save bar:** its height must stay `auto` (Payload fixes it at 44px, which hung the buttons off the screen). Safari's engine has not been tested here; only Chrome's phone emulation.
- **Photo speed:** photos are served with long cache headers (`Media.upload.modifyResponseHeaders`: a week in the browser, a year on Netlify's network, cleared by each deploy). Before, they were `no-cache` and every view ran a function that re-read storage. **Because of that cache, uploads get a random suffix** so a file name is never reused. A deleted photo's direct link can keep working until the next deploy. The library grid uses `thumb`, not `card`.
- **Hidden places** (`destinations.hidden`, migration `*_hide_places`): hidden from visitors' API reads; every public query must also filter `hidden: { not_equals: true }` (local API reads ignore access rules). Trips and stories are hidden by unpublishing. On all three boards hidden cards sort last with a solid red tag.
- **Profile photo** (`users.avatar`): picked on the account page (straight from the phone's photos or the library; `canvas/Portrait`), dragged and zoomed inside the circle (`users.avatarFrame`, `lib/face.ts`, kept on the person so the photo is unchanged elsewhere), shown in the top bar by `studio/Avatar`. It is an ordinary library photo, so it is public like the rest and `board/uses.ts` warns before deleting it.
- **Visitor counts** (`visits` table, one row per day): `VisitPing` on the public site calls `/api/visit` once a day per browser. Only totals are stored (no IP, cookie or identifier); the only thing kept in the visitor's browser is the date. Not counted: signed-in people, browsers that have opened the admin, obvious robots. "New" means a browser not seen before, so one person on a phone and a laptop counts twice, and clearing browser data counts again. Days end at midnight Chicago time (`lib/visits.ts`). The home screen shows unique, new and returning for today, 7 and 30 days: each ping also says how many days since the last one, kept per day as `gaps` counts, so a browser is counted once per period (`visitorsIn`). Unique = new + returning, where returning means seen before the period began. Counting starts the day it is deployed. Migration `*_profile_photo_and_visits` is add-only (its `ON DELETE set null` was added by hand).
- **Check every admin page for sideways scroll after touching the header or `phone.scss`** (a story, trip, photo, person, settings and account page, not only lists): anything wider than the screen makes the phone zoom the whole page out. Breadcrumbs shrink with "…"; section tabs are a grid on phones.
- **Settings, Page text, accounts** use the same `canvas/` components. A new setting needs a component in its config.
- **Editable pages:** all six main pages plus every trip, story and place page. Text: page text, a few settings, and each trip/story/place title, summary and hero photo. Publishing is refused if that trip or story has unpublished draft changes.
- **Photo framing:** focal point plus `zoom` (1–2.5×) on the photo itself (migration `*_photo_zoom`), so it applies everywhere the photo is used. A photo that already fills a frame's full width cannot move sideways without zoom. **The editor preview must keep the shape of a real screen**: an earlier fixed-width, tall preview showed movement that the live site didn't.
- **Page covers:** each main page and the home sign-off can have its own photo (`aboutHero`, `workHero`, `journalHero`, `tripsHero`, `destinationsHero`, `signoffImage`). Empty means it borrows the one it showed before; the page passes that as `data-fallback` so the editor can still frame it. Removing a cover is done in Site settings → Page covers. **Migration `*_page_covers` is hand-written to add columns only**: Payload's generated version rebuilt `settings`, which cascades into the stats and trip steps inside a transaction. Check every settings migration for this.
- **Spacing:** select a section, drag the pink handles or use the sliders (space above, space below, gap under the heading), desktop and phones separately, with reset. Saved in `settings.spacing` (migration `20261213_190450_spacing_controls`, add-only) and printed as `<style id="site-spacing">` by the site layout; `src/lib/spacing.ts` validates it. Sections on trip, story and place pages, and the footer, are shared by all of them. **A saved override beats the design default, including the 50px rule below heroes.**
- **To make new content editable:** text `<Ed id="copy.page.key">` (or `data-edit="settings.x"` / `"doc.collection.id.field"`), photos `data-photo`, sections `data-space="page.name" data-section="Label"`.
- **Custom admin views are public unless they check the user.** `EditSite.tsx` redirects signed-out visitors; do the same for any new view.
- ⌘K searches commands; the sidebar stays open on laptops unless closed.

## 7. Security (summary; full detail in SECURITY.md)

- **Post-quantum TLS:** X25519MLKEM768 at the Netlify edge and on outbound calls to Anthropic, Turso and Stripe Checkout.
  - The app's own crypto is symmetric only: HMAC-SHA256 with a 256-bit secret, and PBKDF2.
  - Verify after each deploy with `npm run check:pq -- <domain>`.
- **Headers:** CSP, HSTS, nosniff, frame protection, Referrer-Policy and Permissions-Policy. No `X-Powered-By`.
- **API surface:**
  - GraphQL is removed.
  - Private fields (rough notes, AI captions, AI voice and rules) are readable only when logged in.
  - Bookings, enquiries, subscribers and users require login.
- **Uploads:** raster photos only; SVG is refused.
- **Links:** every stored link must be `https://`.
- **Forms:** honeypot, per-IP rate limits, length caps in the handler and the database, and no subscriber enumeration.
- **Login:** lockout after 5 wrong passwords for 15 minutes; 8-hour sessions; Secure, SameSite=Lax cookies.
- **Dependencies:** `npm audit` must stay at 0. Overrides for `happy-dom` and `esbuild` are in `package.json`; remove them once upstream catches up.
- **Structured data:** JSON-LD is serialised with `<` escaped (`\u003c`) so content can't close the script tag.
- **Adding something new:** a new public field, form, upload type or outside service needs its access rule, a length cap and a CSP entry, and a line in SECURITY.md.

## 8. Pending

### Admin phase: dashboard, all-page editor and spacing are built
- **Done:** the Studio home and "Edit my site" for every page, with section spacing (see section 6, "The Studio").
- **Next:** hiding sections, adding new sections.
- **Editor gaps:** numbers in the field log and hero stats, trip itineraries, lists, FAQs, story body text and the booking steps you have customised are edited in their forms; card contents are edited on their own page.
- The old prototype (`public/_mockup/`, ignored by git) is superseded and can be deleted.
- [ ] **Section builder** for pages: add, remove and drag to reorder ready-made sections, each with safe options (photo side, size, background, spacing, prayer flags), with Live Preview. Not free-form pixel drag-and-drop (breaks phones and consistency).
- [ ] Studio forms (trips, stories, settings) still use Payload's layout in our colours: simplify labels, grouping and help text.
- [ ] Decide on **user roles** (owner vs. editor). Today every login can do everything, including reading bookings and subscribers.
- [ ] Decide what else must be editable (images, positions via focal point, menu, footer columns, hero media).

### Before launch: content
- [ ] Replace sample content: bio, stats ("Edit me"), sample posts and trips, placeholder illustrations. Upload a hero photo at least 2400px wide.
- [ ] Move the Facebook link from the Instagram box to the Facebook box in Site settings.
- [ ] Review the default "How booking works" copy. Step 3 promises an itinerary, packing list and acclimatisation notes before departure; keep it only if true.
- [ ] Wording: the site says "Himalayas"; check your own stories for "the Himalaya".
- [ ] The Khumbu destination's photo is a beach portrait; pick a mountain photo.
- [ ] Add a map pin to any new destination (Latitude / Longitude).
- [ ] The Salkantay trip's partner name is the placeholder "Partner Operator".
- [ ] Check the prayer flags on your own phone (wording, order, size).

### Before launch: setup and security
- [ ] Upgrade Node to 24.22.3 or later (Payload requirement; currently 24.13).
- [ ] Netlify: Turso database, Cloudflare R2 media bucket, environment variables. `PAYLOAD_SECRET` 32+ random bytes, and **set `NEXT_PUBLIC_SERVER_URL`** to the real address (login cross-site protection and Stripe return links depend on it).
- [ ] Connect an email service (Resend or Postmark). Until then **password reset does not work** and nothing emails you about new enquiries or bookings; check the Studio.
- [ ] Stripe: test keys, a deposit end to end, webhook, then live keys. Never tested yet.
- [ ] Overbooking: spots are taken when payment completes, so two people paying for the last spot at once could both succeed. Decide whether to hold spots at checkout.
- [ ] Turn on the AI writer (`ant auth login` or `ANTHROPIC_API_KEY`) and run one real draft.
- [ ] Choose a production map tile provider and add it to the CSP.
- [ ] Custom domain, then `npm run check:pq -- <domain>`.
- [ ] Add a rate-limit or WAF rule at Netlify or Cloudflare for form posts and the login.
- [ ] 2-factor authentication for Netlify, Turso, Cloudflare, Stripe, Anthropic and GitHub. The Studio login itself has no second factor.
- [ ] Legal: terms, privacy policy, cookie notice if analytics are added; travel-seller rules for each country you sell in.
- [ ] Never upload private documents (passports, IDs) to Media: every file there is publicly readable.

**Quality check:** run `npm run qa` (dev server running) before calling any change done. It checks every page at 1440×900, 1280×720 and 390×844 in light and dark:
- console and page errors, broken images;
- sideways overflow;
- elements stuck invisible after scrolling;
- `data-qa-equal` rows aligned;
- every in-page `#link` landing below the sticky bars;
- navigation flows: section links work repeatedly with back in between, back restores the exact position, no page blinks, and every trip's overview row is the same height.

It doesn't judge looks, so still screenshot new layouts.

**Tech debt**
- [x] `npm run lint` works (0 errors; 5 minor warnings remain).
- [ ] `npm run test:int` cannot start: the `vite` package it needs is not installed. The browser tests (`test:e2e`) have not been run; they create and delete a test user, so point them at a throwaway database.
- [ ] **Migrations:** when one change both removes and adds fields, the tool asks interactively about renames and hangs in a non-interactive shell. Split it in two (removals first, then additions); see `remove_newsletter_sections` and `newsletter_nudge_text`. Before changing fields, update the local DB columns first (or stop the dev server), or its schema push waits on a y/N prompt.
- [ ] Drizzle's dev-mode schema sync miscopies columns when fields are inserted mid-group. Add new fields at the end of a group, or check the generated migration (see `20261213_053910_socials_and_limits`).
- [ ] Work since the initial commit is not committed to git.

**Next design passes**
- [x] Journal and Trips index pages (done 2026-12-13).
- [x] Destinations (index and detail) and About (done 2026-12-13).
- [x] Trip detail and Work with me (done 2026-12-13).
- [ ] Story (journal post) page and the 404 page: design pass still to do (the story already uses the shared hero).
- [ ] Idea offered, not decided: a shared elevation scale across trips.

## 9. Change log

- **2026-12-12**
  - First build: Payload + Next.js, AI writer, three booking modes, field-journal design.
- **2026-12-13**
  - Homepage audit:
    - Subgrid trip cards; rails aligned to the grid.
    - Sage manifesto band with a ridge edge.
    - New logo and cut-paper arrows; social icons.
    - Collage stacks on mobile; 2-column footer.
  - Security hardening:
    - Leaks closed, headers added, GraphQL removed, SVG uploads blocked.
    - Rate limits, login lockout, 0 audit findings, post-quantum TLS verified.
  - Rail fixes and new controls:
    - Glitch fixed (inner-layer animation, exact snap targets, no per-frame React renders).
    - Hiker buttons and footprint trail.
    - Manifesto spacing tightened.
  - Hiker gets a sun hat. Apple-style scroll-linked motion: hero shrinks to a card, words light up, scrubbed card reveals, parallax collage, count-up stats, sign-off zoom.
  - Journal and Trips redesigned with shared page patterns:
    - Journal: photo hero (latest story) with counted stats and a latest-story glass card; sticky faceted filter bar with a region dropdown; editorial grid (feature + aligned cards + "ask me" gap card); destinations rail; newsletter ridge band; hiker pagination; 404 past the last page.
    - Trips: photo hero (next departure) with stats and a next-departure card; availability and region filters; departures board by year; "How booking works" ridge band with footprint trail (editable in Studio); "Don't see your dates?" and private-trek cards; past trips rail.
    - Fixes: the hero grows on phones instead of running under the header; the filter menu is no longer clipped; filter pills no longer snap to the screen edge; the year label meets contrast.
  - Destinations and About redesigned:
    - Destinations index: photo hero (most-explored place) with counted stats; jump bar by region; muted world map with grouped pins and trip routes; region board with photo cards and live counts; "trail that isn't on the map yet" ridge band.
    - Destination detail: hero with that place's numbers and next trip; map with its trails; departures-board rows; editorial story grid; "other places" rail in a ridge band.
    - About: photo hero with a polaroid portrait and the field-log stats counting up; the story with a sticky contents, socials and CTA column; "why I walk" lighting up word by word; places rail; trek-with-me and work-with-me cards.
    - New: optional destination map pins (migration `destination_pins`, columns appended); zero stats hidden; first heading in rich text sits flush.
  - Trip detail and Work with me redesigned; light and dark mode added; Home in the nav; every page headline editable:
    - Trip detail:
      - Photo hero with the trip's numbers and a price/reserve glass card; sticky section bar (Overview / Day by day / What's included / Questions / Book).
      - Highlights, elevation chart and a sticky booking panel; day-by-day map.
      - Included (sage) and not-included cards with a collage; "How booking works" band; FAQ beside an "ask a question" column; "More departures" rail.
    - Work with me: photo hero; service cards that open the form pre-set to the right topic (`?type=`); "How we'd work together" footprint band; recent stories as a portfolio rail; contact column with socials beside the form.
    - Theme: dark palette, light islands, map and chart support, toggle with no flash, contrast verified (all pairs AA). The full menu shows from 1280px; below that, the compact menu with the theme icon.
    - Page text global (migration `page_text`, new table); verified end to end (edit → live page → clear → default; the public gets 403).
  - Bug-fix round (user's list):
    - Home and Journal: "Himalayas"; the permanently highlighted first destination tile removed.
    - Journal and Trips: hero cards replaced with `Spotlight`; filter pills and region menu land on the results; the menu closes after a choice.
    - Trips: back button no longer glides or replays the hero (global smooth scroll removed); "Book" lands below the sticky bar.
    - Trip page: elevation card and booking panel aligned (no reveal beside a static panel; the chart grows to fill); "More departures" has top spacing.
    - Trip cards line up in scrolling rows too (fixed title and facts heights; rail items fill the row).
    - Story page: duplicate gallery photos removed (fixes the duplicate-key console error).
  - Second bug-fix round (user's list):
    - Homepage story and destination cards restored (the rail full-height rule had overridden their sizes).
    - `NavMotion`: glides and fades everywhere; back/forward no longer jumps or replays the hero.
    - Spotlight made calm and professional.
    - Trip overview rebuilt as an equal-height row; "Book" lands fully clear of the bars (shared `--anchor-offset`); trips without an itinerary get "At a glance" and an "itinerary coming soon" section.
    - Itinerary days and map pins are clickable; the scroll highlight is frame-accurate.
    - Elevation markers stay round.
    - Admin Itinerary check added.
    - `npm run qa` added: 132 page views pass.
  - Third bug-fix round:
    - The page-change blink is gone (no fades; back/forward restored before paint; intent-based detection).
    - Section links work on the second click after back.
    - The story trek panel follows the theme.
    - The itinerary map is stationary, there's a hand cursor, and clicking a day doesn't move the page.
    - Every trip overview is a fixed 660px row, and the partner panel has real content.
    - Destinations has region and country filters.
    - QA gained navigation and consistency flows.
  - Story pages now use the shared `PageHero`, so opening a story looks exactly like opening any other page (the story-only view transition was removed for consistency).
  - Footer shows the current page and isn't clickable there; footer Journal links glide to the stories; same-page and filter-only links glide instead of resetting to the top.
  - Fixed: after pressing back, the next click to a section (e.g. "Plan a private trek", the Three ways cards) loaded instantly instead of gliding. A late popstate flag was the cause; it was removed.
  - Hero consistency: one shared height (`.hero-size`) and one arrival sequence (line by line, side card last) for the homepage and every other page. The Spotlight card's separate slide-in was removed.
  - Home hero back to full screen; the bottom 15% fades smoothly into the page colour, with a walking boot-print scroll cue. (Glass/frosted versions were tried and rejected; the drifting light band was removed.)
  - Home hero: all fades removed at the user's request (the photo-coloured fade, its per-photo colour field, backfill script and migration were reverted). Full-screen photo with the boot-print scroll cue.
  - Home: the gap between the hero and "Come walk with me" was tightened (top padding 50px desktop / 56px phone), and the scroll cue now lands just below the header.
  - Footer alignment: headings level with the brand name, the current-page dot no longer shifts its link, social icons flush with the right edge, and the brand moves to its own row below 1280px (it wrapped at 1024px).
  - Footer link columns pushed to the right edge on wide screens.
  - Footer redesigned with the UI/UX and mobile design skills: ridge, three zones, newsletter card with a real subscriber count, footprint trail, back to top, faint wordmark, 44px targets. Migration `footer_text` adds the new footer lines (its copy step was fixed and tested to keep existing rows).
  - Footer decongested: the five-across row became two tiers (newsletter band, then brand and links), with more space between layers.
  - One newsletter form site-wide (the footer); nudges elsewhere glide to it and record the source. Footer sign-off is now a walking hiker on the footprint trail; the faint wordmark was removed.
  - The walking hiker moved to where people see it: the card-row trails (replacing the arrow buttons; the trail is now click/drag/keyboard-controllable and the prints follow his direction) and "How booking works" (walks once to the last step). Footer back to plain boot prints.
  - Footprints now follow the hiker exactly: in "How booking works" each print appears as his feet reach it (JS-timed); in card rows nothing is shown ahead of him and prints fade behind him, with a faint dotted guide at rest.
  - Prayer flags (lungta) added across the "why I walk" ridge on Home and About, with natural wind motion. Fixed a phone sideways overflow caused by the collage's sideways slide-in (sideways reveals are now desktop-only, and the root clips horizontal overflow).
  - Prayer flags now also cross the home hero sky and Himalayan trip, destination and story heroes; the rope runs edge to edge; flag size scales with string length. Phone overflow rechecked at 320/360/375/390/414/430px across 11 pages: nothing overflows.
  - Footer spacing roughly halved throughout (desktop height ~1180px → ~640px); link rows 36px on desktop, 44px on phones.
  - Fixed: the footer boot-print trail was stuck ~35px low (overlapping the copyright line) because its scroll-driven rise couldn't finish at the bottom of the page; it now uses `.reveal-trigger`.
  - Prayer flags became admin-controlled (per page: auto/on/off; site-wide: home hero and bands). Migration `20261213_162851_prayer_flags_controls` (add-only).
  - Proposed next phase: a section builder (add, remove, reorder ready-made sections with safe options and Live Preview) instead of free-form drag-and-drop, to keep the site consistent on every screen.
  - Prayer flags redesigned from real references: printed lungta with real Tibetan text, straight hems, larger and fewer.
  - Flags now use a genuine public-domain woodblock lungta print and are back to the smaller size.
  - Flag print changed to Om Mani Padme Hum (two lines).
  - Flags now carry one word each: Om, Mani, Padme, Hum.
  - Pre-admin check: dependency audit, type check, production build, 132-view QA, anonymous-access tests and a clean-database migration all passed (details in SECURITY.md). Fixed: the local database was not excluded from git; lint was broken and two lint errors (phone menu close, route map ref).
  - The space below every hero (or its sticky bar) is 50px on desktop and phones.
  - Built a clickable prototype of the new admin (dashboard and homepage edit mode).
  - Built the real Studio home and the on-page homepage editor, light and dark. Checked: publish and restore on the local site, signed-out redirect, production build, 132-view QA.
  - The editor now covers every page, with visual section spacing. Checked: publish and restore on the local site, visitor view on desktop and phone, production build, 132-view QA, clean-database migration.
  - Fixed: cover framing appeared to have no effect. The preview was shaped differently from a real screen; added photo zoom and pointer-accurate dragging.
  - Separate cover photos per page and for the sign-off; the About portrait can now be changed in the editor. Upgrade rehearsed on a copy database with data kept.
  - Fixed: the home cover had been tagged as the sign-off photo, so cover uploads appeared at the bottom of the page. **Test photo features by what is painted on screen in the intended section**, not by whether some frame with that name changed. Also fixed: choosing the same file twice, frames with no photo yet, stale photo after publish.
  - Itinerary days now change only on click. The editor lists a page's photos in its left panel, so no photo depends on knowing where to click.
  - Rebuilt the editor as a full-screen editable site with add and hide on the page. The 'Preview shape' rule above still holds: desktop uses the real window.
  - Drag to reorder cards and sections (migration `*_section_order`, add-only). Checked against the visitor view.
  - Owner's goal: WordPress-like ease inside the custom site. Added the photo library; fixed uploads that succeeded but could never be seen (HEIC) and large files being refused.
  - Motion made calmer and smoother: hiker's legs and footprints now move as one; entrances no longer tied to the scroll wheel; off-screen loops rest; hover motion on cards restored.
  - Owner found the form-style collection screens dull and tiring. Redesigned them as writing pages and picture lists.
  - Added select-many with safe delete and bulk actions; Site settings, Page text and People redesigned to match.
  - Photos: one click opens a large view (`studio/Lightbox.tsx`) with previous/next, Esc and click-outside. Fixed: a settings tab holding only the writing box no longer stretches full width.
  - **Studio on a phone** (`app/(payload)/phone.scss`): the page editor fills the screen with Publish on top, tools along the bottom and panels that slide up; photos upload straight from the phone. Anything that needed hover or drag has arrows on touch screens (cards, sections, gallery, lists). Publish is pinned to the bottom of edit pages. Rule: every new admin control must work by tapping, at 390px wide.
  - **Photo framing per screen** (`lib/framing.ts`, media `phoneX/phoneY/phoneZoom`): computers and phones each keep their own framing; a phone follows the computer until set. In the Studio you tap the subject and it is centred. Render photos through `Img` so both framings apply.
  - **Phone editing:** words are typed in a box at the top (above the keyboard), photos carry a "Change photo" button, and move/hide/add/spacing only show in Arrange mode. The page chooser is a full list (`studio/PagePicker.tsx`).
  - **Sign-in** (`components/admin/login`): the site's cover, flags and headline beside the form; every password box has a show/hide eye. 
  - **Testing from a phone at home:** `LAN_TEST=1 NEXT_PUBLIC_SERVER_URL= npm run build`, then `npm run start` with the same two settings, and open `http://<Mac's address>:3000`. It drops the HTTPS requirements for that build only; never set `LAN_TEST` on a host.

  - **Theme script** (`lib/themeBoot.ts`) stays first inside `<body>`. In `<head>` it made React fail to match the live page on real connections and lose dark mode; it never happens on localhost.

- **2026-12-18** (design polish pass)
  - Slashed zeros site-wide (`font-variant-numeric: slashed-zero` on body); text-xs / 0.6–0.7rem text is weight 500, never thin.
  - Eased gradients: `.scrim-t`, `.scrim-b`, `.scrim-hero`, `.scrim-side`, `.shade-warm` use many-stop curves (set strength with `[--s:0.4]`). Use these, not `bg-gradient-to-*`.
  - Shadows over colour are tinted olive (`rgb(20 22 10 / …)` or `rgb(64 72 35 / …)`), never pure black.
  - `.field` keeps a visible focus ring (`:focus-visible` outline); never `outline: none` without a replacement.
  - Journal blockquotes hang the opening quote mark in the margin; `mark.check` highlights stick out past the text (`box-decoration-break: clone`).
  - Itinerary map height uses `svh`, not `dvh`.
  - Urgency wording: "Only 3 spots left" / "Last spot" (trip card and booking panel).
  - Destinations map no longer slides over the sticky filter bar: `.leaflet-container` gets `isolation: isolate; z-index: 0` (Leaflet panes use z-index up to 1000).
  - Destinations with no places at all shows "New places are on the way" + upcoming trips, instead of "No places match".
  - Trip lengths say "1 day", not "1 days".
  - About collage: the tilted photo no longer runs into the next section (extra room under it on phones and desktop).
  - Studio: shadows and scrims tinted olive instead of black; `vh`/`dvh` → `svh`; slashed zeros; `html { overflow-x: clip }`; inline editors keep a visible `:focus-visible` ring; login scrims eased; reduced-motion turns off Studio motion.

- **2026-12-19** (spacing system)
  - Measured every page (desktop + phone): section gaps ranged 60–374px. Replaced ~15 ad-hoc padding combos with one rhythm (`--sec`, `--sec-head`, `--sec-first`); card padding on three tiers; type gaps unified.
  - Fixed: footer ridge covering the last section, empty rail scrubber band, destinations empty state outside its section, phone booking-bar space moved under the footer, tilted notes colliding with headings, story trek-data and sign-up blocks joined the rhythm (`story.data`, `story.signup`).
  - Spacing saved in the Studio still overrides per section; the live site's saved values (120px under some sections, 30px phone values on two home sections) now disagree with the system — reset them in Studio → Spacing to use the design spacing.

- **2026-12-19** (second pass, from the owner's review)
  - Journal "Everything" now includes the newest story (it was left out because the hero also shows it, which emptied the grid with one story).
  - Trips: "Private & custom" panel removed; "Don't see your dates?" is one full-width panel. Its Page text lines are hidden in the Studio (`RETIRED` in `globals/Copy.ts`; columns kept, no migration).
  - Story end: "walk it with me" is a compact trip card beside the sign-up card (one `story.signup` section) instead of two big stacked boxes.
  - Trip page (phones): the collage's second photo had no height, so it showed as an empty white box.
  - "1 day" everywhere (`daysLabel` in `lib/format.ts`), including the Studio's itinerary check.
  - Live Studio spacing overrides cleared (backup: `deploy/settings-backup-live-2026-12-19.json`).
  - Studio: edit pages aligned to the title, phone tabs fill even rows, top-level groups no longer stick out into the gutter, sidebar labels aligned.

- **2026-12-19** (menus)
  - Phone menu (site): stays mounted (`.menu-sheet`, `inert` when shut). Opens: sheet turns solid fast (160ms) and settles down; links rise one by one while their rules draw left to right; "where to next?" and the button arrive last. Closes in ~200ms, all at once. The current page has a highlighter mark that runs past the word (`.menu-here`). The menu button's three lines fold into an ✕ (`.burger`). Measured 60fps open and close; reduced motion: instant.
  - Studio phone menu: same language: a short drift and fade instead of a full-width slide, groups rise in turn (`st-menu-rise`), quick close; tapping a link plays the same exit (`NavHome.tsx`).
  - Spotlight cards: the status badge sits beside the tag from `sm` up and under the facts on phones, so it never wraps. Badge wording: "Only 3 left" / "Last spot".

- **2026-12-19** (owner review 3)
  - **Dark is the default theme** (saved choice wins; the device setting no longer decides). `<html data-theme="dark">` is rendered on the server, so even without JavaScript it's dark.
  - Light theme warmed: paper #f0eadc, stone #e7e0ce, card #f9f6ee (was pure white), edge #dcd4c1, rule #cdc5b2; ember-ink darkened to #a3400a so eyebrows stay ≥4.5:1 on every surface (checked: paper 5.3, stone 4.8, card 5.9).
  - Logo lockup: the mountain's base sits on the name's baseline (`items-baseline` + a 4.6% drop for the drawing's inset). **Header has one centre line through the letters:** the name's capitals, the menu links, the theme toggle and the menu button all centre at 32px; the lockup is lifted 0.36rem for that, and the mountain and sun rise above it like ascenders. Re-measure if the logo or name size changes.
  - "Edit this page" (owner only) is an icon in the desktop header and a row in the phone menu, never floating over the page.
  - Nav says "Journals" (site and Studio).
  - Phone menu current page: an ember stroke under the word (it no longer sits behind the letters).
  - Trip "What's included" is a trail permit: ticket (ticked items, count, "All of this from $price") and a stub ("Bring or budget for") torn along a perforation with notches (`.permit-tear`).

- **2026-12-19** (console warnings)
  - Fonts are declared once in `src/lib/fonts.ts` and shared by the site and the Studio sign-in page. The sign-in page had its own Bricolage (no width axis) and Caveat (one weight) declarations, which produced two extra font files that every public page preloaded and never used ("preloaded but not used" warning). **Never call `next/font` anywhere else.**
  - `Permissions-Policy` no longer names `browsing-topics` (Chrome retired the Topics API and logs an error for unknown features).
  - The sign-in page's link to the site uses `prefetch={false}`: the site is a different root layout, and prefetching it preloaded the site's whole stylesheet on the sign-in page, unused. Links from the Studio to the public site must not prefetch (use `<a>` or `prefetch={false}`).

- **2026-12-19** (content: human copy)
  - Rewrote the site's own copy (Page text, home hero, about, manifesto, stats, booking steps, About story) in Sabita's voice: first person, specific, plain headings, few em dashes or slogans. Style reference: withsunshinesol.com (personal anecdotes, practical facts woven in, soft questions, no hard sell). Defaults in `copyDefaults.ts`, `Settings.ts` and `defaultSteps` match the live copy. Backup of the previous live content: `deploy/content-backup-2026-12-19/`.
  - Column defaults in the DB still hold the old wording (changing them needs a migration that recreates the table in SQLite); harmless, since defaults only apply to new rows.
  - Story "Chasing Stars Beneath Annapurna" rewritten from Sabita's own notes (hook, "at a glance", "before you go", why it stayed with me, five tidied days). Removed leftover sample text; trek data and map now real (Tatopani, North ABC ~4,190 m, Pokhara, Kathmandu; approximate pins); unlinked the sample Annapurna Circuit trip; slug is now `chasing-stars-beneath-annapurna`; the old address redirects permanently (`RETIRED_SLUGS` in `journal/[slug]/page.tsx`, only when the new story exists in that database, so local copies with the old slug still work).
  - Harpers Ferry trip: new title, summary, description (schedule as a list), highlights, included/not included and FAQ; "United States".
  - One-day trips with no itinerary hide "Day by day" (section and link) and say so in "At a glance". Day notes show their paragraphs. Story trek data hides empty facts.
  - Known dev-only warning: a missing story (`/journal/<unknown>`) logs React's "Encountered a script tag while rendering" in development (the not-found boundary re-renders the layout's theme script). Production React doesn't log it.
  - Home hero has no line under the headline (owner's call): headline, buttons, "boots on?". `settings.heroSub` stays as an optional field; the site description falls back to the tagline when it's empty.

- **2026-12-19** (legit numbers, evergreen copy)
  - Every number on the site is either counted from published content (hero stats, destination cards, journal "highest point written up", trip stats) or typed in Site settings → "Your numbers" (Field log + About hero). Typed numbers can use placeholders that stay current: `{next-trip}`, `{next-trip-name}`, `{highest}`, `{countries}`, `{stories}` (`src/lib/liveStats.ts`); a line with nothing to show is hidden.
  - General copy (about blurb, manifesto, About story) names no specific trip or place except Nepal; trips and stories speak for themselves on their own pages.

- **2026-12-19** (editorial structure)
  - **Story and trip text blocks** (Prose.tsx), written as plain lists in the Studio: items starting with `✓` → "Do" list; `✕` → "Don't" list; `★` → highlight cards; every item starting with a **bold label:** → facts card ("At a glance"); a numbered list → the route as a trail of stops.
  - **Day notes** (Itinerary.tsx): blank line = paragraph; `Route: A → B → C` → stop chips; `Highlight:` / `Tip:` / `Heads up:` → coloured callouts.
  - **Difficulty meter** (`Difficulty.tsx`): four graded bars + word (moss → amber → ember → red, `--grade-*`), in the trip hero, At a glance, departure rows, story trek data and the story's side panel.
  - Story pages: the empty right side holds a sticky "In this story" panel (section links from the h2s, difficulty, "Day by day").
  - Hero counts of one ("1 country", "1 region") are hidden until there's a choice.
  - Harpers Ferry hike is Maryland Heights (from the GPS in the Work-with-me hero photo, IMG_1849: 39.3253, −77.7256). Distance from NPS (Overlook Cliff 1.4 mi one way); climb ~210 m / high point ~300 m from onX Maps (third-party, approximate).

- **2026-12-19** (house format everywhere)
  - **One house format** in `src/ai/format.ts` for stories (story/guide/itinerary/gear), trips and places: sections, order, blocks, day-note shape. Used by the AI writer prompts and the Studio's **Structure check** (sidebar on stories, trips, places; live, never blocks saving).
  - **AI writer** works on all three: stories "Draft from photos + notes" (now also rewrites day notes) and "Put it in the house format"; trips "Put it in the house format"; places "Write the place guide" (only from linked stories/trips); "Polish" on all. Needs `ANTHROPIC_API_KEY` on Netlify (not set yet, untested live).
  - **Places have a guide** (`destinations.guide`, migration `20261219_040000_destination_guide`, add-only), shown under the hero with an "In this guide" panel.
  - Stories and trips share one look: section headings are h2 in both; highlights are ★ cards on stone in both.
