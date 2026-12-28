import type { StringOfLength } from './StringOfLength'

/**
 * A string of one character: of a union, the members that are one. A string that is no literal stays as it is.
 * @example
 * Char<'a' | 'bc'> // 'a'
 */
export type Char<S extends string> = StringOfLength<S, 1>
