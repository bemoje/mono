import type { TChar } from '@bemoje/types'
import type { TDigit } from '@bemoje/types'

/**
 * Returns true if the given character is a digit between 0 and 9.
 */
export function isDigit<T extends string>(string: TChar<T>): string is TDigit<T> {
  return /^\d$/.test(string)
}
