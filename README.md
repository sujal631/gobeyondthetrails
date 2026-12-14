# Go Beyond The Trails — trekking journal + trip booking

One website for everything: write stories, manage photos, sell group trips, collect enquiries and newsletter sign-ups — all from a private **Studio** at `/admin`. An **AI writer** (Claude) drafts posts from your photos, itinerary and rough notes.

*The name shown on the site is set in Studio → Site settings.*

## Run it locally

```bash
npm install --legacy-peer-deps
npm run seed        # sample content + a local Studio login (details in .env)
npm run dev         # http://localhost:3000  ·  Studio: http://localhost:3000/admin
```

Your local Studio login is `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `.env`. Change the password after first login (Studio → Users).

**Node:** Payload needs Node 22.23.5+ or 24.22.3+. Upgrade with `nvm install 24` (or from nodejs.org).

### Turn on the AI writer
Either run `ant auth login` (browser sign-in to a Claude Console account), or add `ANTHROPIC_API_KEY=...` to `.env`. Then restart `npm run dev`.

### Turn on deposits (optional)
Add `STRIPE_SECRET_KEY=sk_test_...` to `.env`. Trips set to *Deposit on my site* now open Stripe Checkout. Without a key they fall back to an enquiry form.
For local webhooks: `stripe listen --forward-to localhost:3000/api/stripe/webhook` and copy the `whsec_...` into `STRIPE_WEBHOOK_SECRET`. (The confirmation page also marks the booking paid as a backup.)

## How to write a story with the AI writer

1. Studio → **Journal → Create new**. Give it a working title and save.
2. **Story tab:** upload your photos to *Gallery* (real photos — readers trust them).
3. **Trek data tab:** add each day: distance, ascent, highest point and lat/lng. Altitudes draw the elevation graphic; coordinates draw the map.
4. **AI notes tab:** dump rough notes — bullet points, voice-memo text, any language.
5. Sidebar → **AI writer → Draft from photos + notes.** About a minute later the story, excerpt, SEO fields, Instagram/Pinterest captions and photo alt text are filled in.
6. Search the text for `[[CHECK: …]]`: those are facts the AI couldn't confirm (prices, times, names). **Publishing is blocked until they're all resolved.**
7. Already wrote it yourself? Use **Polish my writing** (fix grammar only / improve flow / make shorter).

Teach it your voice in **Site settings → AI writer**.

## Selling trips

Each trip has a **How people book** setting:

| Mode | What visitors see |
|---|---|
| Deposit on my site | Stripe Checkout for the deposit %, spots tracked automatically |
| Partner website | "Book with {partner}" button to e.g. TrovaTrip |
| Enquiry form | Request form → Studio → Bookings |

Status (*Open, Coming soon, Waitlist, Sold out*) switches the button to a waitlist form automatically, so no button ever goes nowhere.

> Taking payment yourself for multi-day trips can bring seller-of-travel rules (registration in some US states, trust accounts) and needs liability insurance. Many hosts take deposits but contract a licensed local operator to run the trek. Check the rules where you live.

## Deploy to Netlify

Netlify's servers don't keep files between requests, so production needs a hosted database and file storage:

1. **Database:** create a free [Turso](https://turso.tech) database → set `DATABASE_URL` (libsql://…) and `DATABASE_AUTH_TOKEN`. Tables are created from `src/migrations` by `npm run migrate`, which Netlify runs before every build.
2. **Media:** create a Cloudflare R2 bucket (S3-compatible) → set the `S3_*` variables.
3. **Netlify:** push this folder to GitHub → *Add new site → Import* → it reads `netlify.toml`. Add every variable from `.env.example` in *Site settings → Environment variables* (use a new long `PAYLOAD_SECRET`, and set `NEXT_PUBLIC_SERVER_URL` to your Netlify URL).
4. **Stripe webhook:** in the Stripe dashboard add an endpoint `https://YOUR-SITE/api/stripe/webhook` for `checkout.session.completed` → copy its secret to `STRIPE_WEBHOOK_SECRET`.
5. Visit `/admin` on the live site and create your first user.

After changing collections/fields: `npm run payload migrate:create <name>` and commit the new file in `src/migrations`.

## Project map

```
src/
  collections/     Posts, Trips, Destinations, Media, Bookings, Inquiries, Subscribers, Users
  globals/         Site settings (home page text, bio, AI voice)
  ai/              Claude writer (writer.ts) + Studio endpoints (endpoints.ts)
  components/admin AI writer panel, dashboard
  components/site  Design system: symbols, elevation profile, cards, map, booking panel
  app/(frontend)   Public pages
  endpoints/       Stripe webhook
scripts/seed.ts    Sample content (placeholder illustrations, not photos)
```

## Design system
Field-journal style: warm paper `#f5f3ec`, moss actions `#4f6814`, deep olive footer `#212512`, ember `#ee6b17` and violet `#8879e1` as small accents. Bricolage Grotesque (headings), DM Sans (text), Caveat (handwritten asides). Tokens live in `src/app/(frontend)/styles.css`. Every text colour pair meets WCAG AA contrast.

## Quality check

With the dev server running: `npm run qa` checks every page at three screen sizes in light and dark mode (errors, overflow, alignment, anchors under sticky bars). Run it before deploying.

## Project notes

Design rules, motion, security summary and the pending list live in [docs/PROJECT-NOTES.md](docs/PROJECT-NOTES.md). Keep it updated.

## Security

See [SECURITY.md](SECURITY.md) for headers, access rules, rate limits and post-quantum TLS.
After deploying, run `npm run check:pq -- your-site.netlify.app` to confirm visitors get hybrid post-quantum TLS (X25519MLKEM768).
