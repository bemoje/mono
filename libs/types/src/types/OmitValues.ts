import type { Simplify } from 'type-fest'

type MayBeOmitted<Value, V> = [Extract<V, Value> | Extract<Value, V>] extends [never] ? false : true

export type OmitValues<T, V> = Simplify<
  { [K in keyof T as MayBeOmitted<T[K], V> extends true ? never : K]: T[K] } & {
    [K in keyof T as MayBeOmitted<T[K], V> extends true ? K : never]?: T[K]
  }
>
