import Stripe from 'stripe'

let stripe: Stripe | null = null

/** Returns a Stripe client, or null when STRIPE_SECRET_KEY isn't set (bookings fall back to enquiries). */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return null
  stripe ??= new Stripe(key)
  return stripe
}
