import type { TLengthOfString } from './TLengthOfString'

/**
 * A type representing a string of a specific length: of a union, the members of that length. A `string` that is no
 * literal stays as it is, as its length is not known.
 */
export type TStringOfLength<S extends string, Length extends number> = S extends string
  ? string extends S
    ? S
    : TLengthOfString<S> extends Length
      ? S
      : never
  : never
