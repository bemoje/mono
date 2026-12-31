import { ms } from 'enhanced-ms'
import en from 'enhanced-ms/locales/en'

// the longest that a timer runs: a longer one fires at once
const MAX_TIMEOUT_MS = 2 ** 31 - 1
// the parser reads these by their first letters only, and rightly
const SHORT_UNIT_NAMES = ['msec', 'msecs', 'sec', 'secs', 'min', 'mins', 'hr', 'hrs', 'wk', 'wks'] as const
// the parser skips what it does not know: it reads '-5 min foo' as 5 minutes
const WHOLE_TIME = toWholeTimePattern([
  ...Object.values(en.units).flatMap((unit) => {
    return unit.matches
  }),
  ...SHORT_UNIT_NAMES,
])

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
  return (WHOLE_TIME.test(text.toLowerCase()) ? ms(text) : null) ?? NaN
}

function toWholeTimePattern(unitNames: readonly string[]): RegExp {
  const part = String.raw`\d+(?:\.\d+)?\s*(?:${unitNames.join('|')})`
  // nothing, a space, a comma, 'and', or a comma before 'and'
  const separator = String.raw`(?:\s*,)?(?:\s+and(?=\s))?\s*`
  return new RegExp(String.raw`^\s*${part}(?:${separator}${part})*\s*$`)
}
