'use client'

import { useEffect } from 'react'

const EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="pw-slash" d="M4 20 20 4"/></svg>'

/** Puts a show/hide button on every password box in the admin: signing in, resetting, changing. */
export function PasswordEyes({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const add = () => {
      document.querySelectorAll<HTMLInputElement>('input[type="password"]:not([data-eye])').forEach((input) => {
        input.dataset.eye = 'on'
        const wrap = document.createElement('span')
        wrap.className = 'pw-wrap'
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'pw-eye'
        button.innerHTML = EYE
        const set = (shown: boolean) => {
          input.type = shown ? 'text' : 'password'
          button.setAttribute('aria-pressed', String(shown))
          button.setAttribute('aria-label', shown ? 'Hide password' : 'Show password')
        }
        button.addEventListener('click', () => set(input.type === 'password'))
        // Never send or keep a password on screen in plain sight.
        input.form?.addEventListener('submit', () => set(false))
        set(false)
        input.parentElement!.insertBefore(wrap, input)
        wrap.append(input, button)
      })
    }
    add()
    const watch = new MutationObserver(add)
    watch.observe(document.body, { childList: true, subtree: true })
    return () => watch.disconnect()
  }, [])
  return children
}
