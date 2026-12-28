import type { DigitCharacter } from 'type-fest'

/**
 * Whether the string is one digit, '0' to '9'.
 */
export function isDigit(string: string): string is DigitCharacter {
  return /^\d$/.test(string)
}
