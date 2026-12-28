import { KINDS } from './internal/KINDS'
import { hasDuplicatesInIterable } from './core/hasDuplicatesInIterable'
import { kindOf } from './internal/kindOf'

/**
 * Whether a value occurs more than once. Values are the same as they are for a Set: objects by reference, `NaN` equal to `NaN`. For an array. `hasDuplicates.iterable` takes that.
 */
export function hasDuplicates(array: readonly unknown[]): boolean
export function hasDuplicates(collection: object): unknown {
  kindOf('hasDuplicates', hasDuplicates, collection, [KINDS.array])
  return hasDuplicatesInIterable(collection as unknown[])
}
hasDuplicates.iterable = hasDuplicatesInIterable
