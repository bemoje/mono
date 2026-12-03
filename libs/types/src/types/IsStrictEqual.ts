import type { StrictEquals } from './StrictEquals'

/**
 * Test equality with strict matching strategty.
 *
 * Strict EQquality
 * - @see StrictEquals
 * - @see IsStrictEqual
 * @returns {true|false}
 */
export type IsStrictEqual<T, Target> = StrictEquals<T, Target> extends never ? false : true
