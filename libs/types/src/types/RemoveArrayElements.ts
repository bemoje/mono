import type { IsEqual } from 'type-fest'
import type * as example from '../../examples/RemoveArrayElements.example'

/**
 * A tuple without the elements at the given indices, a union in any order. An optional and a rest element stay so, and an
 * index that is not there removes nothing. One that falls where a rest element has others after it gives an array of any
 * of them, as which one it removes is not known.
 *
 * @see {@link example}
 */
export type RemoveArrayElements<
  T extends readonly unknown[],
  Index extends number,
  Before extends unknown[] = [],
> = number extends Index
  ? T[number][]
  : [Index] extends [never]
    ? [...T]
    : T extends readonly []
      ? []
      : StartsWithRest<T> extends true
        ? T[number][]
        : T extends readonly [_?: infer First, ...rest: infer Rest]
          ? IsEqual<T, Rest> extends true
            ? T
            : [
                ...(Before['length'] extends Index ? [] : HeadOf<T, Rest, First>),
                ...RemoveArrayElements<Rest, Exclude<Index, Before['length']>, [...Before, unknown]>,
              ]
          : T

/** Whether the first element is a rest element that has others after it. */
type StartsWithRest<T extends readonly unknown[]> = T extends readonly [unknown, ...unknown[]]
  ? false
  : T extends readonly [...unknown[], infer _Last]
    ? true
    : false

/** The first element as a tuple of one, with its name where there is no rest element. */
type HeadOf<T extends readonly unknown[], Rest extends readonly unknown[], First> = number extends T['length']
  ? T extends readonly [unknown, ...unknown[]]
    ? [First]
    : [First?]
  : T extends readonly [...infer Head, ...Rest]
    ? Head
    : [First]
