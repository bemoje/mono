import type { ObjectKey } from './ObjectKey'
import type * as example from '../../examples/CommonKeys.example'

/**
 * An array of the keys that every object of an array has, as `Object.keys` gives them: a number key as its string, no
 * symbol key. An optional key counts, but not one that can only be `undefined`: TypeScript adds such a key to an object
 * of an array literal that lacks it. `string[]` where no common key is known, as for `[]`.
 *
 * @see {@link example}
 */
export type CommonKeys<T extends readonly object[]> = T extends unknown
  ? KeysOrAny<KeyOfEach<T[number]> & string>
  : never

/** Not distributed: one array of all keys. */
type KeysOrAny<K extends string> = [K] extends [never] ? string[] : K[]

/** The keys of each member of a union, as parameters: what is inferred for all of them is their intersection. */
type KeyOfEach<T> = (T extends unknown ? (key: ObjectKey<WithoutLacking<T>>) => void : never) extends (
  key: infer K
) => void
  ? K
  : never

/** An object type without the optional keys that can only be `undefined`. */
type WithoutLacking<T> = {
  [
    K in keyof T as Record<never, never> extends Pick<T, K>
      ? [Exclude<T[K], undefined>] extends [never]
        ? never
        : K
      : K
  ]: T[K]
}
