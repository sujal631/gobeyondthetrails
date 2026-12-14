import Link from 'next/link'
import type { Metadata } from 'next'
import { getStripe } from '@/lib/stripe'
import { getPayloadClient } from '@/lib/payload'
import { SymbolStrip } from '@/components/site/Symbols'

export const metadata: Metadata = { title: 'You’re booked', robots: { index: false } }

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ session_id?: string }> }

export default async function ReservedPage({ params, searchParams }: Props) {
  const { slug } = await params
  const { session_id } = await searchParams
  const stripe = getStripe()

  let paid = false
  let amount = ''
  let email = ''
  if (stripe && session_id) {
    try {
      const session = await stripe.checkout.sessions.retrieve(session_id)
      paid = session.payment_status === 'paid'
      email = session.customer_details?.email ?? ''
      if (session.amount_total != null && session.currency) {
        amount = new Intl.NumberFormat('en-US', { style: 'currency', currency: session.currency.toUpperCase() }).format(
          session.amount_total / 100,
        )
      }
      // Backup for the webhook (e.g. local dev without the Stripe CLI).
      const bookingId = session.metadata?.bookingId
      if (paid && bookingId) {
        const payload = await getPayloadClient()
        const booking = await payload.findByID({ collection: 'bookings', id: bookingId, depth: 0 }).catch(() => null)
        if (booking && booking.status === 'pending') {
          await payload.update({
            collection: 'bookings',
            id: bookingId,
            data: {
              status: 'deposit-paid',
              payment: { amountPaid: session.amount_total ?? undefined, currency: session.currency ?? undefined, stripeSessionId: session.id },
            },
          })
        }
      }
    } catch {
      /* invalid session id — show the neutral message */
    }
  }

  return (
    <section className="grid min-h-[80svh] place-items-center bg-stone px-6 pb-20 pt-32 text-center">
      <div className="max-w-xl">
        <SymbolStrip className="text-moss" />
        <h1 className="display mt-8 text-5xl leading-tight">{paid ? 'You’re booked. Start training!' : 'Thanks — we’re checking your booking'}</h1>
        <p className="mt-4 text-lg text-earth">
          {paid
            ? `Your ${amount} deposit is confirmed${email ? ` and a receipt is on its way to ${email}` : ''}. I’ll email a welcome pack with the packing list, flights advice and a group chat invite within 48 hours.`
            : 'If you completed payment, you’ll receive a receipt by email shortly. Questions? Just reply to it.'}
        </p>
        <p className="hand mt-6 -rotate-2 text-4xl text-violet-ink">so glad you’re coming!</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/trips/${slug}`} className="btn btn-primary">
            Back to the trip
          </Link>
          <Link href="/journal?kind=gear" className="btn btn-ghost">
            Read the gear guides
          </Link>
        </div>
      </div>
    </section>
  )
}
