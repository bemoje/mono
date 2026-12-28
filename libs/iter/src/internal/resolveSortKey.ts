import type { SortKey } from '../types/SortKey'
import type { SortOrder } from '../types/SortOrder'

/**
 * A key of `sortBy` as its selector and its order: a key that is a selector or the name of a property has no order,
 * and the name of a property becomes the selector that reads it from the value.
 */
export function resolveSortKey<Args extends unknown[], IsAwaited extends boolean = false>(
  key: SortKey<Args, IsAwaited>
): { by: (...args: Args) => unknown; order: SortOrder } {
  const { by, ...order } = typeof key === 'object' ? key : { by: key }
  if (typeof by === 'function') {
    return { by, order }
  }
  return {
    by: (...args) => {
      // The types of the key say that the value has the property
      return (args[0] as Record<PropertyKey, unknown>)[by]
    },
    order,
  }
}
