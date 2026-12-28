import type { Simplify } from 'type-fest'

/**
 * A copy of an object without the properties whose value is one of `V`, as `omitValues` of `@bemoje/object` makes it: a
 * key whose value may be one of them is optional, any other key stays as it is. A symbol key is left out. A record stays
 * a record, as any key of it may be missing already.
 * @example
 * OmitValues<{ a: string; b: number | null }, null> // { a: string; b?: number | null }
 */
export type OmitValues<T, V> = T extends unknown
  ? Simplify<
      { [K in keyof T as MayGo<T, K, V> extends true ? never : Exclude<K, symbol>]: T[K] } & {
        [K in keyof T as MayGo<T, K, V> extends true ? Exclude<K, symbol> : never]?: T[K]
      }
    >
  : never

/** Whether the key is a named one whose value may be one of V. */
type MayGo<T, K extends keyof T, V> =
  Record<never, never> extends Record<K, unknown> ? false : [T[K] & V] extends [never] ? false : true
