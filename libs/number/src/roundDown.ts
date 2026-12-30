import { roundWith } from './roundWith'

/**
 * Round a given number down with a given precision.
 * Shifts with exponential notation to avoid floating-point issues.
 * @param number the number to round; one that is not finite gives `NaN`.
 * @param precision the number of decimal points.
 * @returns The rounded down number.
 */
export function roundDown(number: number, precision = 0): number {
  return roundWith(number, precision, Math.floor)
}
