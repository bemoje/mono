/**
 * A whole number from 0, as a number option gave it.
 *
 * @throws A TypeError when it is none: the message names the option.
 */
export function wholeNumberOfOption(flag: string, value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new TypeError(`--${flag} is a whole number, not ${String(value)}`)
  }
  return value
}
