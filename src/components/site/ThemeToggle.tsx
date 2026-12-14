'use client'

import { useEffect } from 'react'

/** Runs before first paint (inlined in <head>): saved choice, else the device setting. No flash. */
export const themeBootScript = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){}})()`

const current = () => (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light')

function apply(theme: 'light' | 'dark') {
  const root = document.documentElement
  root.classList.add('theme-switching')
  root.setAttribute('data-theme', theme)
  window.setTimeout(() => root.classList.remove('theme-switching'), 400)
}

/** Sun / moon button. Both icons render on the server; CSS shows the right one, so there is no mismatch. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  useEffect(() => {
    // Follow the device setting live until the visitor picks one themselves.
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (!localStorage.getItem('theme')) apply(mq.matches ? 'dark' : 'light')
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const toggle = () => {
    const next = current() === 'dark' ? 'light' : 'dark'
    apply(next)
    try {
      localStorage.setItem('theme', next)
    } catch {
      /* private mode: the choice lasts for this page only */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`theme-toggle group relative grid h-11 w-11 cursor-pointer place-items-center rounded-xl transition-colors ${className}`}
    >
      <span className="sr-only theme-label-light">Switch to dark mode</span>
      <span className="sr-only theme-label-dark">Switch to light mode</span>
      {/* sun: shown in light mode */}
      <svg viewBox="0 0 24 24" className="theme-icon-sun h-[22px] w-[22px] transition-transform duration-500 ease-[var(--ease-expo)] group-hover:rotate-45" aria-hidden>
        <circle cx="12" cy="12" r="4.6" fill="currentColor" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4
          const p = (r: number) => `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`
          return <path key={i} d={`M${p(7.4)} L${p(10.4)}`} stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        })}
      </svg>
      {/* moon: shown in dark mode */}
      <svg viewBox="0 0 24 24" className="theme-icon-moon h-[22px] w-[22px] transition-transform duration-500 ease-[var(--ease-expo)] group-hover:-rotate-12" aria-hidden>
        <path fill="currentColor" d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a.6.6 0 0 0-.8-.7A9.6 9.6 0 1 0 20.9 15.4a.6.6 0 0 0-.7-.8Z" />
        <circle cx="17.2" cy="5.4" r="1.1" fill="currentColor" />
        <circle cx="20.4" cy="9" r="0.8" fill="currentColor" />
      </svg>
    </button>
  )
}
