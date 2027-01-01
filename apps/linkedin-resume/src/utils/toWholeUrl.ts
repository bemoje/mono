const HAS_SCHEME_RE = /^([a-z][a-z\d+.-]*:\/\/|mailto:|tel:)/i

/** The URL as a whole one, a secure web address where it has no scheme, or an empty string when it cannot be one. */
export function toWholeUrl(text: string = ''): string {
  const trimmed = text.trim()
  const hasScheme = HAS_SCHEME_RE.test(trimmed)
  const whole = hasScheme ? trimmed : `https://${trimmed}`
  if (!URL.canParse(whole)) {
    return ''
  }
  const url = new URL(whole)
  // without a scheme, a word with no dot or an email address is no web address
  const isWebAddress = url.hostname.includes('.') && !url.username
  return hasScheme || isWebAddress ? url.href : ''
}
