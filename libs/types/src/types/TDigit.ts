/** @format */
import type { TChar } from './TChar'
import type { TDigits } from './TDigits'

/**
 * A type representing a digit between 0 and 9: any of them for a `string` that is no literal.
 */
export type TDigit<T extends string> = TChar<T> & TDigits
