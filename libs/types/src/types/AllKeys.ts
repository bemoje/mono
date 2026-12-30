import type { ObjectKey } from './ObjectKey'
import type * as example from '../../examples/AllKeys.example'

/**
 * An array of the keys that any object of an array has, as `Object.keys` gives them: a number key as its string, no symbol
 * key. `string[]` where no key is known, as for `[]`.
 *
 * @see {@link example}
 */
export type AllKeys<T extends readonly object[]> = [ObjectKey<T[number]>] extends [never]
  ? string[]
  : ObjectKey<T[number]>[]
