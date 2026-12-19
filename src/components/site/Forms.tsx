'use client'

import { useActionState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { Arrow } from './Brand'
import { subscribe, sendInquiry, type FormState } from '@/app/(frontend)/actions'

/** Hidden honeypot. Bots fill it, people don't see it. */
export function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Leave this empty
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  )
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state) return null
  return (
    <p role={state.ok ? 'status' : 'alert'} className={`mt-3 flex items-center gap-2 text-sm ${state.ok ? '' : 'text-ember-ink'}`}>
      {state.ok && <Check className="h-4 w-4" aria-hidden />}
      {state.message}
    </p>
  )
}

export function NewsletterForm({ source = 'site', tone = 'light' }: { source?: string; tone?: 'light' | 'dark' }) {
  const [state, action, pending] = useActionState(subscribe, null)
  if (state?.ok) return <FormMessage state={state} />
  return (
    <form action={action} className="relative">
      <Honeypot />
      {/* Uncontrolled: a nudge elsewhere on the page can set where this sign-up came from. */}
      <input type="hidden" name="source" defaultValue={source} data-newsletter-source />
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="sr-only" htmlFor={`nl-${source}`}>
          Email address
        </label>
        <input
          id={`nl-${source}`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className={`field flex-1 ${tone === 'dark' ? 'border-transparent bg-cream' : ''}`}
        />
        <button className={`btn ${tone === 'dark' ? 'btn-sand' : 'btn-primary'}`} disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Arrow className="h-4 w-4" />}
          {pending ? 'Joining…' : 'Join the list'}
        </button>
      </div>
      <FormMessage state={state} />
    </form>
  )
}

export function InquiryForm({ defaultType = 'brand' }: { defaultType?: string }) {
  const [state, action, pending] = useActionState(sendInquiry, null)
  if (state?.ok)
    return (
      <div className="rounded-[24px] bg-sage p-6 md:p-8">
        <p className="display text-2xl">Thank you!</p>
        <p className="mt-2 text-earth">{state.message}</p>
      </div>
    )
  return (
    <form action={action} className="relative grid gap-4">
      <Honeypot />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-semibold">
          Name
          <input name="name" required autoComplete="name" className="field font-normal" />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          Email
          <input name="email" type="email" required autoComplete="email" className="field font-normal" />
        </label>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-sm font-semibold">What’s this about?</legend>
        <div className="flex flex-wrap gap-2">
          {[
            ['brand', 'Brand partnership'],
            ['property', 'Tourism / property'],
            ['custom-trip', 'Private trip'],
            ['hi', 'Just saying hi'],
          ].map(([v, l]) => (
            <label
              key={v}
              className="cursor-pointer rounded-xl border-[1.5px] border-edge bg-card px-3.5 py-2.5 text-sm transition-colors has-[:checked]:border-moss has-[:checked]:bg-moss has-[:checked]:text-paper has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-moss"
            >
              <input type="radio" name="type" value={v} defaultChecked={v === defaultType} className="sr-only" />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="grid gap-1.5 text-sm font-semibold">
        Website or social link <span className="font-normal text-earth">(optional)</span>
        <input name="link" type="url" placeholder="https://" className="field font-normal" />
      </label>
      <label className="grid gap-1.5 text-sm font-semibold">
        Message
        <textarea name="message" required minLength={10} rows={5} className="field font-normal" />
      </label>
      <div>
        <button className="btn btn-primary" disabled={pending}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {pending ? 'Sending…' : 'Send message'}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  )
}

/**
 * A one-line prompt that doesn't repeat the form: it glides down to the
 * footer's sign-up, notes where the visitor came from, and puts the cursor
 * in the email box.
 */
export function NewsletterNudge({ label, source, className = 'btn btn-primary' }: { label: React.ReactNode; source: string; className?: string }) {
  const go = () => {
    const band = document.getElementById('newsletter')
    const input = document.getElementById('nl-footer') as HTMLInputElement | null
    if (!band || !input) return
    const hidden = input.form?.querySelector<HTMLInputElement>('[data-newsletter-source]')
    if (hidden) hidden.value = source
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    band.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
    window.setTimeout(() => input.focus({ preventScroll: true }), reduce ? 0 : 650)
  }
  return (
    <button type="button" onClick={go} className={`group ${className}`}>
      {label} <Arrow dir="down" className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5" />
    </button>
  )
}
