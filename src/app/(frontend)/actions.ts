'use server'

import { redirect } from 'next/navigation'
import { getPayloadClient, siteUrl } from '@/lib/payload'
import { getStripe } from '@/lib/stripe'
import { allow } from '@/lib/rateLimit'

export type FormState = { ok: boolean; message: string } | null

/** A form value as trimmed text, cut to `max` characters so nobody can post megabytes. */
const str = (fd: FormData, k: string, max = 200) => {
  const v = fd.get(k)
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}
const validEmail = (e: string) => e.length <= 254 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/.test(e)
const httpsOrEmpty = (v: string) => {
  if (!v) return undefined
  try {
    return new URL(v).protocol === 'https:' ? v : null
  } catch {
    return null
  }
}
const SOURCES = ['footer', 'trips', 'story', 'destination', 'home', 'journal', 'about', 'trip', 'site']
const tooMany: FormState = { ok: false, message: 'Too many tries — please wait a few minutes and try again.' }
// Hidden field real people never fill in.
const isBot = (fd: FormData) => str(fd, 'company_website') !== ''

export async function subscribe(_: FormState, fd: FormData): Promise<FormState> {
  if (isBot(fd)) return { ok: true, message: 'Thanks!' }
  if (!(await allow('subscribe', 5, 10 * 60_000))) return tooMany
  const email = str(fd, 'email', 254).toLowerCase()
  if (!validEmail(email)) return { ok: false, message: 'That email doesn’t look right.' }
  const source = str(fd, 'source', 20)
  const payload = await getPayloadClient()
  const existing = await payload.find({ collection: 'subscribers', where: { email: { equals: email } }, limit: 1 })
  if (!existing.docs.length) {
    try {
      await payload.create({
        collection: 'subscribers',
        data: {
          email,
          firstName: str(fd, 'firstName', 80) || undefined,
          source: SOURCES.includes(source) ? source : 'site',
        },
      })
    } catch (err) {
      // Two sign-ups for the same address at once: the unique index wins, the person is still subscribed.
      const again = await payload.find({ collection: 'subscribers', where: { email: { equals: email } }, limit: 1 })
      if (!again.docs.length) {
        payload.logger.error({ err }, 'subscribe failed')
        return { ok: false, message: 'Something went wrong — please try again.' }
      }
    }
  }
  // Same answer whether or not the address was already listed, so the form can't be used to check who's subscribed.
  return { ok: true, message: 'You’re on the list. See you on the trail.' }
}

export async function sendInquiry(_: FormState, fd: FormData): Promise<FormState> {
  if (isBot(fd)) return { ok: true, message: 'Thanks!' }
  if (!(await allow('inquiry', 3, 10 * 60_000))) return tooMany
  const name = str(fd, 'name', 120)
  const email = str(fd, 'email', 254)
  const message = str(fd, 'message', 5000)
  if (!name || !validEmail(email) || message.length < 10) {
    return { ok: false, message: 'Please add your name, a valid email and a short message.' }
  }
  const link = httpsOrEmpty(str(fd, 'link', 500))
  if (link === null) return { ok: false, message: 'The link should start with https://' }
  const type = str(fd, 'type')
  const payload = await getPayloadClient()
  await payload.create({
    collection: 'inquiries',
    data: {
      name,
      email,
      message,
      link,
      type: (['brand', 'property', 'custom-trip', 'hi'].includes(type) ? type : 'hi') as 'brand',
    },
  })
  return { ok: true, message: 'Message received — I reply within a few days, often from a trailhead.' }
}

export async function reserveTrip(_: FormState, fd: FormData): Promise<FormState> {
  if (isBot(fd)) return { ok: true, message: 'Thanks!' }
  if (!(await allow('reserve', 5, 10 * 60_000))) return tooMany
  const slug = str(fd, 'trip', 100)
  const name = str(fd, 'name', 120)
  const email = str(fd, 'email', 254)
  const travelers = Math.min(6, Math.max(1, Number(fd.get('travelers')) || 1))
  if (!name || !validEmail(email)) return { ok: false, message: 'Please add your name and a valid email.' }

  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'trips',
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    limit: 1,
    depth: 0,
  })
  const trip = docs[0]
  if (!trip) return { ok: false, message: 'This trip is no longer available.' }

  const stripe = getStripe()
  const canPay = trip.bookingMode === 'direct' && trip.status === 'open' && stripe
  if (canPay && typeof trip.spotsLeft === 'number' && travelers > trip.spotsLeft) {
    return { ok: false, message: `Only ${trip.spotsLeft} spot${trip.spotsLeft === 1 ? '' : 's'} left.` }
  }

  const booking = await payload.create({
    collection: 'bookings',
    data: {
      trip: trip.id,
      name,
      email,
      phone: str(fd, 'phone', 40) || undefined,
      travelers,
      message: str(fd, 'message', 3000) || undefined,
      status: canPay ? 'pending' : 'enquiry',
    },
  })

  if (!canPay) {
    return {
      ok: true,
      message:
        trip.status === 'open'
          ? 'Request received! I’ll email you within 48 hours with next steps.'
          : 'You’re on the list — you’ll be first to hear when spots open.',
    }
  }

  const deposit = Math.round(trip.price * ((trip.depositPercent ?? 25) / 100) * 100)
  const base = siteUrl()
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: email,
    line_items: [
      {
        quantity: travelers,
        price_data: {
          currency: trip.currency ?? 'usd',
          unit_amount: deposit,
          product_data: {
            name: `Deposit · ${trip.title}`,
            description: `${trip.depositPercent ?? 25}% deposit per traveller. Balance due before departure.`,
          },
        },
      },
    ],
    metadata: { bookingId: String(booking.id), tripId: String(trip.id) },
    success_url: `${base}/trips/${trip.slug}/reserved?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/trips/${trip.slug}?cancelled=1`,
  })
  await payload.update({
    collection: 'bookings',
    id: booking.id,
    data: { payment: { stripeSessionId: session.id } },
  })
  if (!session.url) return { ok: false, message: 'Payment could not start. Please try again.' }
  redirect(session.url)
}
