# Security notes — Go Beyond The Trails

## Post-quantum cryptography (PQC)

| Where crypto happens | What protects it | Quantum-safe? |
|---|---|---|
| Visitor ⇄ site (HTTPS) | Netlify's edge terminates TLS 1.3 with the hybrid key exchange **X25519MLKEM768** (X25519 + ML-KEM-768, NIST FIPS 203). HSTS forces HTTPS. | Yes. Checked on Netlify-hosted hosts with `npm run check:pq` |
| Site ⇄ Anthropic, Turso, Stripe Checkout | Node 24 ships OpenSSL 3.5, which offers X25519MLKEM768 by default | Yes for these. **api.stripe.com is still classical**, and only Stripe can change that |
| Studio login tokens | HMAC-SHA256 with `PAYLOAD_SECRET` (must be 32+ random bytes; enforced at start-up in production) | Yes. Symmetric keys of 256 bits keep 128-bit strength against Grover's algorithm |
| Passwords | PBKDF2-SHA256, salted (Payload default) | Yes, for the same reason |
| Stripe webhooks | HMAC-SHA256 signature check | Yes |

The app itself uses no RSA or elliptic-curve signatures, which are the parts quantum computers break. What matters is the transport: TLS key exchange is where "harvest now, decrypt later" applies.

After every deploy, or after adding a custom domain, run:

```bash
npm run check:pq -- yourdomain.com
```

If you later put Cloudflare in front of Netlify, keep "post-quantum to origin" on (it is the default).

## What's in place

- **Headers** (`next.config.ts`):
  - CSP: scripts only from this site; no plugins or framing by other sites; forms post only here or to Stripe Checkout.
  - HSTS (2 years, preload), `nosniff`, `X-Frame-Options`, Referrer-Policy, Permissions-Policy and COOP.
  - `X-Powered-By` is removed.
- **API surface**:
  - GraphQL is disabled.
  - Private fields are visible only to logged-in users: post rough notes, AI social captions, and the AI voice profile and writing rules.
  - Bookings, enquiries, subscribers and users all require login.
- **Uploads**: photo formats only. SVG is refused, because an SVG can carry script.
- **Links**: every link in the settings (socials, hero video) and enquiry links must start with `https://`. This blocks `javascript:` links.
- **Forms**:
  - A honeypot field catches bots.
  - Each form has a per-IP rate limit: newsletter 5, enquiry 3, booking 5 per 10 minutes.
  - Every field has a length cap, enforced in the form handler and again in the database.
  - The newsletter gives the same reply whether or not an address is already subscribed, so nobody can use it to check who's on the list.
- **Login**: the account locks for 15 minutes after 5 wrong passwords. Sessions last 8 hours. Cookies are Secure and SameSite=Lax in production.
- **Publishing**: a story with an unresolved `[[CHECK: …]]` marker can't go live, even through the API.
- **Dependencies**: `npm audit` reports 0 known vulnerabilities. `package.json` overrides pin patched `happy-dom` and `esbuild`; remove an override once Payload ships the fix itself.

## Last check: 2026-12-13 (local development copy)

| Check | Result |
|---|---|
| `npm audit` (all and production) | 0 known vulnerabilities |
| Type check, production build | Pass |
| `npm run qa` (132 page views) | No problems |
| All 9 migrations on an empty database | Applied cleanly |
| Anonymous read of users, bookings, enquiries, subscribers, preferences, draft versions | Refused (403) |
| Anonymous create/update (trips, stories, places, photos, settings, users, first-admin) | Refused (403) |
| GraphQL | Not available (404) |
| Drafts in public API | None returned |
| Security headers | Present |
| Secrets in files git would commit | None found |
| Database file in git | Was **not** excluded; now ignored (`*.db`). It had never been committed |

**Not verified:** login lockout and form rate limits (configured, not exercised); Stripe payments and webhook (not configured); post-quantum TLS on this site (needs a deploy); the Studio's own screens; no independent penetration test.

## Known limits

- One access level: any Studio login can do everything, including reading bookings and subscribers.
- No second factor on the Studio login, and no email service yet, so password reset does not work.
- Every file in Media is publicly readable.
- The rate limiter lives in memory, so each serverless instance counts separately. For real abuse, add a Netlify (or Cloudflare) rate-limit or WAF rule on `POST /`, `/trips/*` and `/work-with-me`.
- The CSP allows inline scripts, which Next.js needs without per-request nonces. Nonces would make every page dynamic, which is slower and costs more.
- Turn on 2-factor authentication for the Netlify, Turso, Cloudflare, Stripe and Anthropic accounts. Most breaches start with those accounts, not with the code.
