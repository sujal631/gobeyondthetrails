'use client'

import { useEffect, useRef } from 'react'
import { useField, useFormFields } from '@payloadcms/ui'

type Props = { path: string; field: { label?: unknown; name?: string; maxLength?: number; required?: boolean }; placeholder?: string }

/** A text box that grows with what is typed, so it reads like the page. */
export function Grow({ value, onChange, focus, ...rest }: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> & { value: string; onChange: (v: string) => void; focus?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (focus) ref.current?.focus()
  }, [focus])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      el.style.height = 'auto'
      el.style.height = `${el.scrollHeight + 2}px`
    }
    fit()
    // Also when it becomes visible or changes width (tabs, window size).
    const seen = new ResizeObserver(() => el.scrollHeight > el.clientHeight + 4 && fit())
    seen.observe(el)
    return () => seen.disconnect()
  }, [value])
  return <textarea ref={ref} rows={1} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
}

const Problem = ({ show, message }: { show?: boolean; message?: string }) => (show && message ? <p className="cv-problem">{message}</p> : null)

/** The page's headline, typed straight in. */
export function Title({ path, placeholder = 'Give it a title' }: Props) {
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  return (
    <div className="cv-title">
      <Grow aria-label="Title" placeholder={placeholder} value={value ?? ''} onChange={(v) => setValue(v.replace(/\n/g, ' '))} />
      <Problem show={showError} message={errorMessage} />
    </div>
  )
}

/** A paragraph typed in place: summaries, intros, notes. */
export function Prose({ path, field, placeholder, look = 'box', label, help }: Props & { look?: 'lead' | 'box' | 'hand'; label?: string; help?: string }) {
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  const max = field.maxLength
  return (
    <div className={`cv-block cv-prose cv-${look}`}>
      {label && <span className="cv-label">{label}</span>}
      <Grow aria-label={label ?? placeholder} placeholder={placeholder} maxLength={max} value={value ?? ''} onChange={(v) => setValue(v)} />
      {help && <p className="cv-help">{help}</p>}
      {max && value ? <small className="cv-count">{value.length} / {max}</small> : null}
      <Problem show={showError} message={errorMessage} />
    </div>
  )
}

/** A short single line with a plain label. */
export function Line({ path, placeholder, label, help }: Props & { label?: string; help?: string }) {
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  return (
    <label className="cv-block cv-line">
      <span className="cv-label">{label}</span>
      <input type="text" placeholder={placeholder} value={value ?? ''} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
      {help && <small className="cv-help">{help}</small>}
      <Problem show={showError} message={errorMessage} />
    </label>
  )
}

/** The page's web address, shown the way visitors see it. */
export function Address({ path, prefix }: Props & { prefix: string }) {
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  return (
    <label className="cv-block cv-address">
      <span className="cv-label">Web address</span>
      <span>
        <i>{prefix}</i>
        <input type="text" placeholder="made from the title" value={value ?? ''} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
      </span>
      <Problem show={showError} message={errorMessage} />
    </label>
  )
}

/** How the story will look in Google, edited where you see it. Used on metaTitle; also edits metaDescription. */
export function SearchPreview({ path }: Props) {
  const title = useField<string>({ path })
  const about = useField<string>({ path: 'metaDescription' })
  const { name, excerpt, slug } = useFormFields(([f]) => ({ name: f.title?.value as string | undefined, excerpt: f.excerpt?.value as string | undefined, slug: f.slug?.value as string | undefined }))
  return (
    <div className="cv-block cv-google">
      <span className="cv-label">How it looks in Google</span>
      <div>
        <small>your site › journal › {slug || '…'}</small>
        <Grow aria-label="Search title" maxLength={70} placeholder={name || 'Story title'} value={title.value ?? ''} onChange={title.setValue} />
        <Grow aria-label="Search description" maxLength={170} placeholder={excerpt || 'One or two sentences about the story'} value={about.value ?? ''} onChange={about.setValue} />
      </div>
      <p className="cv-help">Leave these empty to use the title and summary.</p>
    </div>
  )
}

/** Fields that another block already edits. */
export const Nothing = () => null

/** One piece of wording on the site: edit it, or go back to the original. */
export function Wording({ path, label, original }: { path: string; label: string; original: string }) {
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  const changed = Boolean(value) && value !== original
  return (
    <div className="cv-block cv-wording" data-changed={changed}>
      <span className="cv-label">
        {label}
        {changed && <i>Changed</i>}
        {changed && (
          <button type="button" onClick={() => setValue(original)}>
            Use original
          </button>
        )}
      </span>
      <Grow aria-label={label} placeholder={original} maxLength={400} value={value ?? ''} onChange={setValue} />
      <Problem show={showError} message={errorMessage} />
    </div>
  )
}
