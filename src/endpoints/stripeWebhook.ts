import type { Endpoint } from 'payload'
import type Stripe from 'stripe'
import { getStripe } from '../lib/stripe'

/** POST /api/stripe/webhook — marks a booking as paid when Stripe Checkout completes. */
export const stripeWebhook: Endpoint = {
  path: '/stripe/webhook',
  method: 'post',
  handler: async (req) => {
    const stripe = getStripe()
    const secret = process.env.STRIPE_WEBHOOK_SECRET
    if (!stripe || !secret) return Response.json({ error: 'Stripe not configured' }, { status: 501 })

    const signature = req.headers.get('stripe-signature')
    const raw = await req.text?.()
    if (!signature || !raw) return Response.json({ error: 'Bad request' }, { status: 400 })

    let event: Stripe.Event
    try {
      event = stripe.webhooks.constructEvent(raw, signature, secret)
    } catch {
      return Response.json({ error: 'Invalid signature' }, { status: 400 })
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object
      const bookingId = session.metadata?.bookingId
      if (bookingId && session.payment_status === 'paid') {
        const booking = await req.payload.findByID({ collection: 'bookings', id: bookingId, depth: 0 })
        if (booking.status !== 'deposit-paid') {
          await req.payload.update({
            collection: 'bookings',
            id: bookingId,
            data: {
              status: 'deposit-paid',
              payment: {
                amountPaid: session.amount_total ?? undefined,
                currency: session.currency ?? undefined,
                stripeSessionId: session.id,
              },
            },
          })
          // Hold the spots.
          const tripId = typeof booking.trip === 'object' ? booking.trip.id : booking.trip
          const trip = await req.payload.findByID({ collection: 'trips', id: tripId, depth: 0 })
          if (typeof trip.spotsLeft === 'number') {
            const left = Math.max(0, trip.spotsLeft - (booking.travelers ?? 1))
            await req.payload.update({
              collection: 'trips',
              id: tripId,
              data: { spotsLeft: left, ...(left === 0 ? { status: 'sold-out' } : {}) },
            })
          }
        }
      }
    }
    return Response.json({ received: true })
  },
}
