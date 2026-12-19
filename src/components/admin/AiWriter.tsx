'use client'

import { useState } from 'react'
import { useDocumentInfo, useFormModified } from '@payloadcms/ui'

type Status =
  | { kind: 'idle' }
  | { kind: 'working'; label: string }
  | { kind: 'done'; lines: string[]; title: string }
  | { kind: 'error'; message: string }

const box: React.CSSProperties = {
  border: '1px solid var(--theme-elevation-150)',
  borderRadius: 12,
  padding: 16,
  marginBottom: 24,
  background: 'var(--theme-elevation-50)',
}
const btn: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: 'none',
  fontWeight: 700,
  cursor: 'pointer',
  background: '#4f6814',
  color: '#f5f3ec',
  marginTop: 8,
}
const ghost: React.CSSProperties = {
  ...btn,
  background: 'transparent',
  color: 'var(--theme-text)',
  border: '1px solid var(--theme-elevation-250)',
}
const label: React.CSSProperties = { fontSize: 12, display: 'block', marginTop: 10, opacity: 0.8 }
const select: React.CSSProperties = {
  width: '100%',
  padding: 8,
  borderRadius: 8,
  marginTop: 4,
  background: 'var(--theme-input-bg)',
  color: 'var(--theme-text)',
  border: '1px solid var(--theme-elevation-250)',
}

const NOUN: Record<string, string> = { posts: 'story', trips: 'trip', destinations: 'place' }

export function AiWriter() {
  const { id, collectionSlug = 'posts' } = useDocumentInfo()
  const noun = NOUN[collectionSlug] ?? 'page'
  const isPost = collectionSlug === 'posts'
  const modified = useFormModified()
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [length, setLength] = useState('medium')
  const [keepTitle, setKeepTitle] = useState(false)
  const [mode, setMode] = useState('grammar')

  const busy = status.kind === 'working'

  async function call(path: string, payload: object, workingLabel: string) {
    if (!id) {
      setStatus({ kind: 'error', message: `Save this ${noun} once (give it a title), then use the AI writer.` })
      return
    }
    if (modified) {
      setStatus({ kind: 'error', message: 'Wait a moment for autosave (or press Save draft), then try again.' })
      return
    }
    setStatus({ kind: 'working', label: workingLabel })
    try {
      const res = await fetch(`/api/${collectionSlug}/${id}/${path}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Something went wrong.')
      return json
    } catch (e) {
      setStatus({ kind: 'error', message: e instanceof Error ? e.message : String(e) })
    }
  }

  async function draft() {
    const ok = window.confirm(
      'The AI will write a new draft into this story (text, excerpt, SEO, social captions and photo descriptions). Your current story text will be replaced — older versions stay in the Versions tab. Continue?',
    )
    if (!ok) return
    const json = await call('ai-draft', { length, keepTitle }, 'Reading your photos and notes… (about a minute)')
    if (!json) return
    setStatus({
      kind: 'done',
      title: 'Draft written. Reloading…',
      lines: json.checks?.length
        ? [`${json.checks.length} things to check — search the text for [[CHECK`]
        : ['Nothing flagged to check.'],
    })
    setTimeout(() => window.location.reload(), 1600)
  }

  async function structure() {
    const ok = window.confirm(
      collectionSlug === 'destinations'
        ? 'The AI will write this place’s guide in the house format, using only your stories and trips linked to it. The current guide will be replaced. Continue?'
        : `The AI will rework this ${noun} into the house format (At a glance, route, highlights, Do / Skip, day notes) using only what’s already here. ${isPost || collectionSlug === 'trips' ? 'Older versions stay in the Versions tab. ' : ''}Continue?`,
    )
    if (!ok) return
    const json = await call('ai-structure', {}, 'Reworking it into the house format… (about a minute)')
    if (!json) return
    setStatus({
      kind: 'done',
      title: 'Done. Reloading…',
      lines: [
        ...(json.changes ?? []),
        json.checks?.length ? `${json.checks.length} things to check: search the text for [[CHECK` : 'Nothing flagged to check.',
      ],
    })
    setTimeout(() => window.location.reload(), 2400)
  }

  async function polish() {
    const json = await call('ai-polish', { mode }, 'Polishing your writing…')
    if (!json) return
    setStatus({ kind: 'done', title: 'Polished. Reloading…', lines: json.changes ?? [] })
    setTimeout(() => window.location.reload(), 2200)
  }

  return (
    <div style={box}>
      <div style={{ fontWeight: 700, fontSize: 16 }}>AI writer</div>
      <p style={{ fontSize: 12, opacity: 0.8, margin: '6px 0 0' }}>
        {isPost
          ? 'Add photos, days and rough notes, then draft. '
          : collectionSlug === 'trips'
            ? 'Fill in the trip’s facts and a rough description, then put it in the house format. '
            : 'Link your stories and trips to this place, then write its guide. '}
        It never invents facts: anything it can&apos;t confirm is marked <code>[[CHECK: …]]</code>.
      </p>
      {isPost && (
        <>

      <label style={label}>
        Length
        <select style={select} value={length} onChange={(e) => setLength(e.target.value)} disabled={busy}>
          <option value="short">Short (~800 words)</option>
          <option value="medium">Medium (~1,500 words)</option>
          <option value="long">Long guide (~2,500 words)</option>
        </select>
      </label>
      <label style={{ ...label, display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" checked={keepTitle} onChange={(e) => setKeepTitle(e.target.checked)} />
        Keep my title
      </label>
      <button type="button" style={{ ...btn, opacity: busy ? 0.6 : 1 }} onClick={draft} disabled={busy}>
        Draft from photos + notes
      </button>
        </>
      )}
      <button type="button" style={{ ...(isPost ? ghost : btn), opacity: busy ? 0.6 : 1 }} onClick={structure} disabled={busy}>
        {collectionSlug === 'destinations' ? 'Write the place guide' : 'Put it in the house format'}
      </button>

      <hr style={{ margin: '16px 0', border: 0, borderTop: '1px solid var(--theme-elevation-150)' }} />

      <label style={label}>
        Improve what I wrote
        <select style={select} value={mode} onChange={(e) => setMode(e.target.value)} disabled={busy}>
          <option value="grammar">Fix grammar only</option>
          <option value="flow">Improve flow</option>
          <option value="tighten">Make it shorter</option>
        </select>
      </label>
      <button type="button" style={{ ...ghost, opacity: busy ? 0.6 : 1 }} onClick={polish} disabled={busy}>
        Polish my writing
      </button>

      <div aria-live="polite" style={{ fontSize: 12, marginTop: 12 }}>
        {status.kind === 'working' && <span>{status.label}</span>}
        {status.kind === 'error' && <span style={{ color: 'var(--theme-error-500)' }}>{status.message}</span>}
        {status.kind === 'done' && (
          <div>
            <strong>{status.title}</strong>
            <ul style={{ paddingLeft: 16, margin: '6px 0 0' }}>
              {status.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
