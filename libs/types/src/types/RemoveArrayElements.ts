import type { IsEqual } from 'type-fest'

/**
 * A tuple without the elements at the given indices, a union in any order. An optional and a rest element stay so, and an
 * index that is not there removes nothing.
 * @example
 * RemoveArrayElements<[1, 2, 3, 4], 2 | 0> // [2, 4]
 */
export type RemoveArrayElements<
  T extends readonly unknown[],
  Index extends number,
  Before extends unknown[] = [],
> = number extends Index
  ? T[number][]
  : T extends readonly []
    ? []
    : T extends readonly [_?: infer First, ...rest: infer Rest]
      ? IsEqual<T, Rest> extends true
        ? T
        : [
            ...(Before['length'] extends Index ? [] : HeadOf<T, Rest, First>),
            ...RemoveArrayElements<Rest, Index, [...Before, unknown]>,
          ]
      : T

/** The first element as a tuple of one, with its name where there is no rest element. */
type HeadOf<T extends readonly unknown[], Rest extends readonly unknown[], First> = number extends T['length']
  ? T extends readonly [unknown, ...unknown[]]
    ? [First]
    : [First?]
  : T extends readonly [...infer Head, ...Rest]
    ? Head
    : [First]
