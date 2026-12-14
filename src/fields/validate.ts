import type { TextFieldSingleValidation } from 'payload'

/** Only full https:// links. Blocks javascript:, data: and plain-http links in anything rendered as a link. */
export const httpsUrl: TextFieldSingleValidation = (value) => {
  if (!value) return true
  try {
    const u = new URL(value)
    return u.protocol === 'https:' ? true : 'Use a full link that starts with https://'
  } catch {
    return 'Use a full link that starts with https://'
  }
}
