import type { SortKey } from '../types/SortKey'
import type { SortKeys } from '../types/SortKeys'
import { resolveSortKey } from './resolveSortKey'

type Adapt<From extends unknown[], To extends unknown[]> = (
  by: (...args: From) => unknown
) => (...args: To) => unknown

/**
 * The sort keys with each selector replaced by one that takes other parameters, the order of each key kept: how a
 * form for one kind of collection hands its keys to the form for arrays. The name of a property is one of the
 * value that the selector is first given, so it is resolved before the selector is replaced.
 */
export function adaptSortKeys<From extends unknown[], To extends unknown[]>(
  keys: Readonly<SortKeys<From>>,
  adapt: Adapt<From, To>
): SortKeys<To> {
  const [first, ...rest] = keys
  return [
    adaptSortKey(first, adapt),
    ...rest.map((key) => {
      return adaptSortKey(key, adapt)
    }),
  ]
}

function adaptSortKey<From extends unknown[], To extends unknown[]>(
  key: SortKey<From>,
  adapt: Adapt<From, To>
): SortKey<To> {
  const { by, order } = resolveSortKey(key)
  // The cast: the adapted selector gives what the selector gives, so the key
  // still fits its order
  return { ...order, by: adapt(by) } as SortKey<To>
}
