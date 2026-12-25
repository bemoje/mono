const DIGITS_PATTERN = /^\d+$/

/**
 * A whole number an option gave: its digits as text, or a whole number. Not `Number` of any value: `''` would be 0,
 * `true` 1 and `'1e1'` 10.
 *
 * @throws {TypeError} When it is none: the message names the option.
 */
export function wholeNumberOfOption(flag: string, value: unknown): number {
  const isWholeNumber =
    typeof value === 'number' ? Number.isInteger(value) : typeof value === 'string' && DIGITS_PATTERN.test(value)
  if (!isWholeNumber) {
    throw new TypeError(`--${flag} is a whole number, not ${String(value)}`)
  }
  return Number(value)
}
