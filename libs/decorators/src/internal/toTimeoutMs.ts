import { ms } from 'enhanced-ms'

// the longest that a timer runs: a longer one fires at once
const MAX_TIMEOUT_MS = 2 ** 31 - 1
// the parser ignores the sign: it reads '-5 min' as 5 minutes
const MINUS_SIGN_FIRST = /^\s*[-\u2212]/

/**
 * A `maxAge` in ms, or `undefined`, for no expiry, when there is none.
 * @throws a RangeError for one that is no time, or that no timer can wait
 */
export function toTimeoutMs(maxAge: number | string | undefined): number | undefined {
  if (maxAge === undefined) {
    return undefined
  }
  const timeoutMs = typeof maxAge === 'number' ? maxAge : parseTime(maxAge)
  const isPossible = timeoutMs >= 1 && timeoutMs <= MAX_TIMEOUT_MS
  if (!isPossible) {
    throw new RangeError(
      `maxAge has to be from 1 ms to ${MAX_TIMEOUT_MS} ms (24.8 days), a number or a text such as '10 min', not '${maxAge}'.`
    )
  }
  return timeoutMs
}

function parseTime(text: string): number {
  return MINUS_SIGN_FIRST.test(text) ? NaN : (ms(text) ?? NaN)
}
