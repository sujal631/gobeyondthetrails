'use client'

import { useActionState, useState } from 'react'
import { Check, Loader2, Minus, Plus, ShieldCheck } from 'lucide-react'
import { Arrow } from './Brand'
import { reserveTrip } from '@/app/(frontend)/actions'
import { FormMessage, Honeypot } from './Forms'

export type BookingTrip = {
  slug: string
  title: string
  status: string
  bookingMode: 'direct' | 'partner' | 'enquiry'
  price: number
  currency: string
  depositPercent: number
  spotsLeft?: number | null
  dates: string
  paymentNote?: string | null
  singleSupplement?: number | null
  partnerName?: string | null
  partnerUrl?: string | null
}

const fmt = (n: number, c: string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: c.toUpperCase(), maximumFractionDigits: 0 }).format(n)

export function BookingPanel({ trip, stripeReady }: { trip: BookingTrip; stripeReady: boolean }) {
  const [state, action, pending] = useActionState(reserveTrip, null)
  const [travelers, setTravelers] = useState(1)
  const open = trip.status === 'open'
  const payNow = open && trip.bookingMode === 'direct' && stripeReady
  const partner = open && trip.bookingMode === 'partner' && trip.partnerUrl
  const maxT = Math.min(6, trip.spotsLeft && trip.spotsLeft > 0 ? trip.spotsLeft : 6)
  const deposit = Math.round(trip.price * (trip.depositPercent / 100))

  const cta = payNow
    ? `Reserve · pay ${fmt(deposit * travelers, trip.currency)} deposit`
    : open
      ? 'Request a spot'
      : trip.status === 'completed'
        ? 'This trip has finished'
        : 'Join the waitlist'

  return (
    <div id="book" className="anchor-target flex w-full flex-col rounded-[24px] border-[1.5px] border-edge bg-card p-6 shadow-[0_10px_30px_rgb(64_72_35/0.08)] md:p-8">
      <div className="flex items-baseline justify-between gap-3">
        <p>
          <span className="display text-4xl">{fmt(trip.price, trip.currency)}</span>
          <span className="ml-1 text-sm text-earth">per person</span>
        </p>
        {open && typeof trip.spotsLeft === 'number' && trip.spotsLeft <= 6 && (
          <span className="eyebrow rounded-lg bg-peach px-2.5 py-1.5 text-[0.68rem] text-ember-ink">
            {trip.spotsLeft === 1 ? 'Last spot' : `Only ${trip.spotsLeft} left`}
          </span>
        )}
      </div>
      <ul className="mt-4 grid gap-1.5 text-sm text-earth">
        <li>{trip.dates}</li>
        {payNow && (
          <li>
            {trip.depositPercent}% deposit today ({fmt(deposit, trip.currency)}), balance before departure
          </li>
        )}
        {trip.paymentNote && <li>{trip.paymentNote}</li>}
        {trip.singleSupplement ? <li>Private room +{fmt(trip.singleSupplement, trip.currency)}</li> : null}
      </ul>

      {partner ? (
        <div className="mt-6 flex flex-1 flex-col">
          <ul className="grid gap-3 border-t border-edge pt-5 text-[0.95rem]">
            {[
              `You book and pay with ${trip.partnerName || 'our partner'}, a trusted operator I work with.`,
              'I host the trip and walk every day with the group.',
              'Same small group, same route and dates as listed here.',
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sage text-olive">
                  <Check className="h-3.5 w-3.5" aria-hidden />
                </span>
                {t}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-earth">
            Questions before you book?{' '}
            <a href="/work-with-me?type=custom-trip#contact" className="font-semibold text-moss underline underline-offset-4">
              Ask me first
            </a>
          </p>
          <a href={trip.partnerUrl!} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-auto w-full text-base">
            Book with {trip.partnerName || 'our partner'} <Arrow dir="up-right" className="h-4 w-4" />
          </a>
          <p className="mt-3 text-center text-xs text-earth">Opens {trip.partnerName || 'the partner'}’s site in a new tab</p>
        </div>
      ) : state?.ok ? (
        <div className="mt-6 flex-1 rounded-2xl bg-sage p-5">
          <p className="display text-xl">You’re in the queue!</p>
          <p className="mt-1 text-olive">{state.message}</p>
        </div>
      ) : (
        <form action={action} className="relative mt-6 flex flex-1 flex-col gap-3">
          <Honeypot />
          <input type="hidden" name="trip" value={trip.slug} />
          <input type="hidden" name="travelers" value={travelers} />
          <label className="grid gap-1 text-sm font-semibold">
            Full name
            <input name="name" required autoComplete="name" className="field font-normal" />
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Email
            <input name="email" type="email" required autoComplete="email" className="field font-normal" />
          </label>
          {trip.status !== 'completed' && (
            <div className="flex items-center justify-between rounded-[14px] border-[1.5px] border-edge px-3 py-1.5">
              <span className="text-sm font-semibold" id="trav-label">
                Travellers
              </span>
              <div className="flex items-center gap-1" role="group" aria-labelledby="trav-label">
                <button
                  type="button"
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl hover:bg-stone disabled:opacity-40"
                  onClick={() => setTravelers((t) => Math.max(1, t - 1))}
                  disabled={travelers <= 1}
                  aria-label="One fewer traveller"
                >
                  <Minus className="h-4 w-4" aria-hidden />
                </button>
                <output className="w-6 text-center font-bold" aria-live="polite">
                  {travelers}
                </output>
                <button
                  type="button"
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl hover:bg-stone disabled:opacity-40"
                  onClick={() => setTravelers((t) => Math.min(maxT, t + 1))}
                  disabled={travelers >= maxT}
                  aria-label="One more traveller"
                >
                  <Plus className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          )}
          {!payNow && (
            <label className="grid gap-1 text-sm font-semibold">
              Anything I should know? <span className="font-normal text-earth">(optional)</span>
              <textarea name="message" rows={3} className="field font-normal" />
            </label>
          )}
          <button className="btn btn-primary mt-auto w-full text-base" disabled={pending || trip.status === 'completed'}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {pending ? (payNow ? 'Opening secure checkout…' : 'Sending…') : cta}
          </button>
          {payNow && (
            <p className="flex items-center gap-2 text-xs text-earth">
              <ShieldCheck className="h-4 w-4 text-moss" aria-hidden /> Secure payment by Stripe. Cards, Apple Pay, Google Pay.
            </p>
          )}
          <FormMessage state={state} />
        </form>
      )}
    </div>
  )
}

/** Thumb-zone bar on phones: price + jump to the booking panel. */
export function MobileBookingBar({ price, label }: { price: string; label: string }) {
  return (
    <div className="book-bar fixed inset-x-0 bottom-0 z-40 border-t border-edge bg-paper/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur lg:hidden">
      <div className="flex items-center justify-between gap-4">
        <p>
          <span className="display text-2xl">{price}</span>
          <span className="ml-1 text-xs text-earth">pp</span>
        </p>
        <a href="#book" className="btn btn-primary flex-1 text-base">
          {label}
        </a>
      </div>
    </div>
  )
}
