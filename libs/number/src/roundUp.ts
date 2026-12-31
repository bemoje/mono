import { roundWith } from './roundWith'

/**
 * Round a given number up with a given precision.
 * Shifts with exponential notation to avoid floating-point issues.
 */
export function roundUp(
  /** One that is not finite gives `NaN`. */
  number: number,
  /** The number of decimal places to keep. */
  precision: number = 0
): number {
  return roundWith(number, precision, Math.ceil)
}
