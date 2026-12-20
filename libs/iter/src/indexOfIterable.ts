import enumerate from 'iter-tools/methods/enumerate'
import { keyOfEntries } from './keyOfEntries'

/**
 * The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. Reads no further once
 * it is found.
 */
export function indexOfIterable<T>(iterable: Iterable<T>, value: T): number {
  return keyOfEntries(enumerate(iterable), value) ?? -1
}
