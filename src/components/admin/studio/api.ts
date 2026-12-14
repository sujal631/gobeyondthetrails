/** Payload's REST API, with the signed-in user's cookie. */
export const api = async (url: string, init?: RequestInit) => {
  const res = await fetch(url, { credentials: 'include', ...init })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new Error(body?.errors?.[0]?.data?.errors?.[0]?.message || body?.errors?.[0]?.message || `The server said ${res.status}`)
  return body
}

export const send = (url: string, data: unknown, method = 'POST') => api(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
