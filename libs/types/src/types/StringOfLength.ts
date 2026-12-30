import type { StringLength } from 'type-fest'
import type * as example from '../../examples/StringOfLength.example'

/**
 * A string of the given length: of a union, the members that have it. A string that is no literal, as `string` or
 * `` `a${string}` ``, stays as it is: its length is not known.
 *
 * @see {@link example}
 */
export type StringOfLength<S extends string, Length extends number> = S extends string
  ? number extends StringLength<S>
    ? S
    : StringLength<S> extends Length
      ? S
      : never
  : never
